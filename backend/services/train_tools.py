import sqlite3
from pathlib import Path
import json
from pathlib import Path
DB_PATH = Path(__file__).resolve().parent.parent / "data" / "railvaani.db"

# Common city aliases so natural speech works cleanly
CITY_ALIASES = {
    "delhi": ["NDLS", "DEE", "NZM", "DLI", "ANVT"],
    "new delhi": ["NDLS", "DEE", "NZM", "DLI"],
    "mumbai": ["MMCT", "BCT", "BDTS", "CSMT", "LTT", "DDR"],
    "udaipur": ["UDZ"],
    "jaipur": ["JP"],
    "ajmer": ["AII"],
    "jodhpur": ["JU"],
    "kota": ["KOTA"],
    "ahmedabad": ["ADI"],
    "bangalore": ["SBC", "YPR", "SMVB"],
    "bengaluru": ["SBC", "YPR", "SMVB"],
    "kolkata": ["HWH", "SDAH", "KOAA"],
    "chennai": ["MAS", "MS"],
    "hyderabad": ["SC", "HYB", "KCG"],
}


def _get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def resolve_station_codes(query: str, max_results: int = 6) -> list[str]:
    q = query.strip()
    if not q:
        return []
    key = q.lower()
    if key in CITY_ALIASES:
        return CITY_ALIASES[key]

    with _get_conn() as conn:
        # Exact station code match
        row = conn.execute(
            "SELECT code FROM stations WHERE UPPER(code) = UPPER(?)", (q,)
        ).fetchone()
        if row:
            return [row["code"]]

        # Fallback: partial name match
        rows = conn.execute(
            "SELECT code FROM stations WHERE LOWER(name) LIKE ? LIMIT ?",
            (f"%{key}%", max_results),
        ).fetchall()
        return [r["code"] for r in rows]


def search_trains(origin: str, destination: str, day: str | None = None, limit: int = 8) -> dict:
    src_codes = resolve_station_codes(origin)
    dst_codes = resolve_station_codes(destination)

    if not src_codes:
        return {"error": f"Origin station '{origin}' not found.", "trains": []}
    if not dst_codes:
        return {"error": f"Destination station '{destination}' not found.", "trains": []}

    src_ph = ",".join("?" * len(src_codes))
    dst_ph = ",".join("?" * len(dst_codes))

    sql = f"""
        SELECT
            t.train_number,
            t.train_name,
            t.type,
            t.running_days,
            s1.station_code AS from_code,
            s1.station_name AS from_name,
            s1.departure_time AS departure,
            s1.journey_day AS dep_day,
            s2.station_code AS to_code,
            s2.station_name AS to_name,
            s2.arrival_time AS arrival,
            s2.journey_day AS arr_day,
            ROUND(COALESCE(s2.distance, 0) - COALESCE(s1.distance, 0), 1) AS dist_km
        FROM stops s1
        JOIN stops s2
          ON s1.train_number = s2.train_number
         AND s1.sequence < s2.sequence
        JOIN trains t
          ON t.train_number = s1.train_number
        WHERE s1.station_code IN ({src_ph})
          AND s2.station_code IN ({dst_ph})
          AND s1.departure_time IS NOT NULL
          AND s2.arrival_time IS NOT NULL
        ORDER BY s1.departure_time ASC
        LIMIT ?
    """
    params = [*src_codes, *dst_codes, limit * 3]

    with _get_conn() as conn:
        rows = conn.execute(sql, params).fetchall()

    results = []
    seen = set()
    day_filter = day.strip().upper()[:3] if day else None

    for r in rows:
        if r["train_number"] in seen:
            continue
        if day_filter and day_filter not in (r["running_days"] or "").upper():
            continue
        seen.add(r["train_number"])
        results.append(dict(r))
        if len(results) >= limit:
            break

    return {
        "origin_query": origin,
        "destination_query": destination,
        "matched_from_codes": src_codes,
        "matched_to_codes": dst_codes,
        "count": len(results),
        "trains": results,
    }


def get_train_stops(train_number: str) -> dict:
    with _get_conn() as conn:
        train = conn.execute(
            "SELECT train_number, train_name, type, running_days FROM trains WHERE train_number = ?",
            (str(train_number).strip(),),
        ).fetchone()
        if not train:
            return {"error": f"Train {train_number} not found.", "stops": []}

        stops = conn.execute(
            """SELECT sequence, station_code, station_name, arrival_time, departure_time, journey_day, distance
               FROM stops WHERE train_number = ? ORDER BY sequence ASC""",
            (str(train_number).strip(),),
        ).fetchall()

    return {"train": dict(train), "stops": [dict(s) for s in stops]}


if __name__ == "__main__":
    import json
    print(json.dumps(search_trains("Udaipur", "Delhi"), indent=2))


EXPLORE_PATH = Path(__file__).resolve().parent.parent / "data" / "explore_india.json"

MONTH_NAMES = {
    1: "January", 2: "February", 3: "March", 4: "April",
    5: "May", 6: "June", 7: "July", 8: "August",
    9: "September", 10: "October", 11: "November", 12: "December",
}


def _load_explore_data() -> list[dict]:
    with open(EXPLORE_PATH, "r", encoding="utf-8-sig") as f:
        return json.load(f)


def explore_india_destinations(
    month: int | None = None,
    tier: str | None = None,
    tag: str | None = None,
    origin: str | None = None,
    limit: int = 10,
) -> dict:
    """Filter curated India destinations by month, tier (top_10/hidden_gem), or tag.
    If origin is provided, attaches real direct trains from railvaani.db.
    """
    data = _load_explore_data()
    filtered = data

    if month is not None and 1 <= int(month) <= 12:
        m = int(month)
        filtered = [d for d in filtered if m in d.get("best_months", [])]

    if tier:
        t = tier.strip().lower()
        filtered = [d for d in filtered if d.get("tier", "").lower() == t]

    if tag:
        tg = tag.strip().lower()
        filtered = [
            d for d in filtered
            if any(tg in existing.lower() for existing in d.get("tags", []))
        ]

    results = []
    for dest in filtered[: max(1, min(int(limit), 12))]:
        entry = {
            "name": dest["name"],
            "state": dest["state"],
            "station_code": dest["nearest_station_code"],
            "tier": dest["tier"],
            "tags": dest["tags"],
            "ideal_days": dest["ideal_days"],
            "experience": dest["experience"],
            "best_months": [MONTH_NAMES[m] for m in dest["best_months"]],
        }

        if origin:
            train_res = search_trains(origin, dest["nearest_station_code"])
            trains = (
                train_res.get("trains", [])
                if isinstance(train_res, dict)
                else (train_res or [])
            )
            entry["direct_train_count"] = len(trains)
            entry["sample_trains"] = trains[:2]

        results.append(entry)

    return {
        "month": MONTH_NAMES.get(int(month)) if month else None,
        "tier": tier,
        "tag": tag,
        "origin": origin,
        "count": len(results),
        "destinations": results,
    }


def get_reachable_places(origin: str, limit: int = 10) -> dict:
    """Find curated tourist destinations directly reachable by train from origin."""
    origin_codes = resolve_station_codes(origin)
    if not origin_codes:
        return {"origin": origin, "error": f"No station found for '{origin}'", "destinations": []}

    explore_map = {d["nearest_station_code"]: d for d in _load_explore_data()}
    target_codes = [c for c in explore_map.keys() if c not in origin_codes]

    placeholders_orig = ",".join("?" for _ in origin_codes)
    placeholders_dest = ",".join("?" for _ in target_codes)

    query = f"""
        SELECT
            b.station_code AS dest_code,
            COUNT(DISTINCT a.train_number) AS train_count,
            MIN(t.train_number || ' - ' || t.train_name) AS sample_train
        FROM stops a
        JOIN stops b
          ON a.train_number = b.train_number
         AND (
              CAST(b.journey_day AS INTEGER) > CAST(a.journey_day AS INTEGER)
              OR (CAST(b.journey_day AS INTEGER) = CAST(a.journey_day AS INTEGER)
                  AND CAST(b.sequence AS INTEGER) > CAST(a.sequence AS INTEGER))
         )
        JOIN trains t ON t.train_number = a.train_number
        WHERE a.station_code IN ({placeholders_orig})
          AND b.station_code IN ({placeholders_dest})
        GROUP BY b.station_code
        ORDER BY train_count DESC
        LIMIT ?
    """

    conn = sqlite3.connect(DB_PATH)
    try:
        rows = conn.execute(query, (*origin_codes, *target_codes, int(limit))).fetchall()
    finally:
        conn.close()

    reachable = []
    for dest_code, count, sample_train in rows:
        info = explore_map[dest_code]
        reachable.append({
            "name": info["name"],
            "state": info["state"],
            "station_code": dest_code,
            "tier": info["tier"],
            "experience": info["experience"],
            "ideal_days": info["ideal_days"],
            "direct_trains": count,
            "sample_train": sample_train,
        })

    return {
        "origin": origin,
        "origin_codes": origin_codes,
        "count": len(reachable),
        "destinations": reachable,
    }