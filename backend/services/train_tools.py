import json
import math
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "railvaani.db"
EXPLORE_PATH = Path(__file__).resolve().parent.parent / "data" / "explore_india.json"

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
    "bhopal": ["BPL", "RKMP"],
    "indore": ["INDB"],
    "ratlam": ["RTM"],
    "ujjain": ["UJN"],
    "pune": ["PUNE"],
    "bangalore": ["SBC", "YPR", "SMVB"],
    "bengaluru": ["SBC", "YPR", "SMVB"],
    "kolkata": ["HWH", "SDAH", "KOAA"],
    "chennai": ["MAS", "MS"],
    "hyderabad": ["SC", "HYB", "KCG"],
}

MONTH_NAMES = {
    1: "January", 2: "February", 3: "March", 4: "April",
    5: "May", 6: "June", 7: "July", 8: "August",
    9: "September", 10: "October", 11: "November", 12: "December",
}


def _get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance between two lat/lon points in km."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _time_to_minutes(t: str | None) -> int | None:
    """Parse 'HH:MM' or 'HH:MM:SS' into minutes since midnight."""
    if not t:
        return None
    s = str(t).strip()
    if s in ("", "-", "--", "Source", "Destination", "First", "Last", "NULL"):
        return None
    parts = s.split(":")
    if len(parts) < 2:
        return None
    try:
        hh, mm = int(parts[0]), int(parts[1])
        if 0 <= hh < 24 and 0 <= mm < 60:
            return hh * 60 + mm
    except ValueError:
        return None
    return None


def _buffer_status(buffer_mins: int) -> str:
    """China 12306 inspired buffer-aware transfer classification."""
    if buffer_mins < 35:
        return "RISKY"
    if buffer_mins < 60:
        return "TIGHT"
    return "SAFE"


def resolve_station_codes(query: str, max_results: int = 6) -> list[str]:
    q = query.strip()
    if not q:
        return []
    key = q.lower()
    if key in CITY_ALIASES:
        return CITY_ALIASES[key]

    with _get_conn() as conn:
        row = conn.execute(
            "SELECT code FROM stations WHERE UPPER(code) = UPPER(?)", (q,)
        ).fetchone()
        if row:
            return [row["code"]]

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

    with _get_conn() as conn:
        rows = conn.execute(query, (*origin_codes, *target_codes, int(limit))).fetchall()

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


def _find_corridor_hubs(
    conn: sqlite3.Connection,
    origin_codes: list[str],
    dest_codes: list[str],
    max_detour_ratio: float = 1.45,
) -> tuple[list[str], dict[str, tuple[float, float]]]:
    """Find valid hub stations along the real geographic corridor using Haversine distance."""
    o_ph = ",".join("?" for _ in origin_codes)
    d_ph = ",".join("?" for _ in dest_codes)

    coords: dict[str, tuple[float, float]] = {}
    for row in conn.execute(
        f"SELECT code, lat, lon FROM stations WHERE code IN ({o_ph},{d_ph}) AND lat IS NOT NULL AND lon IS NOT NULL",
        (*origin_codes, *dest_codes),
    ).fetchall():
        coords[row["code"]] = (float(row["lat"]), float(row["lon"]))

    origin_pts = [coords[c] for c in origin_codes if c in coords]
    dest_pts = [coords[c] for c in dest_codes if c in coords]
    if not origin_pts or not dest_pts:
        return [], coords

    o_lat, o_lon = origin_pts[0]
    d_lat, d_lon = dest_pts[0]
    direct_km = _haversine_km(o_lat, o_lon, d_lat, d_lon)
    max_route_km = max(direct_km * max_detour_ratio, direct_km + 120.0)

    # Bounding box pre-filter in SQL so scan stays lightning fast
    pad = max(1.5, direct_km / 180.0)
    min_lat, max_lat = min(o_lat, d_lat) - pad, max(o_lat, d_lat) + pad
    min_lon, max_lon = min(o_lon, d_lon) - pad, max(o_lon, d_lon) + pad

    excluded = set(origin_codes + dest_codes)
    hub_candidates = []
    for row in conn.execute(
        """SELECT code, lat, lon FROM stations
           WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
             AND lat IS NOT NULL AND lon IS NOT NULL""",
        (min_lat, max_lat, min_lon, max_lon),
    ).fetchall():
        code = row["code"]
        if code in excluded:
            continue
        h_lat, h_lon = float(row["lat"]), float(row["lon"])
        leg1 = _haversine_km(o_lat, o_lon, h_lat, h_lon)
        leg2 = _haversine_km(h_lat, h_lon, d_lat, d_lon)
        if leg1 >= 30 and leg2 >= 30 and (leg1 + leg2) <= max_route_km:
            coords[code] = (h_lat, h_lon)
            hub_candidates.append(code)

    return hub_candidates, coords


def find_connecting_trains(
    origin: str,
    destination: str,
    min_buffer_mins: int = 35,
    max_buffer_mins: int = 360,
    limit: int = 5,
) -> dict[str, Any]:
    """
    Find 2-leg connecting train journeys (origin -> hub -> destination)
    filtered along the real geographic corridor (Haversine <= 1.45x direct distance)
    and ranked by shortest route + buffer-aware safety (SAFE / TIGHT / RISKY).
    """
    origin_codes = resolve_station_codes(origin)
    dest_codes = resolve_station_codes(destination)

    if not origin_codes or not dest_codes:
        return {
            "origin": origin,
            "destination": destination,
            "error": "Could not resolve origin or destination station.",
            "connections": [],
        }

    with _get_conn() as conn:
        corridor_hubs, coords = _find_corridor_hubs(conn, origin_codes, dest_codes)
        if not corridor_hubs:
            return {
                "origin": origin,
                "destination": destination,
                "matched_from_codes": origin_codes,
                "matched_to_codes": dest_codes,
                "count": 0,
                "connections": [],
            }

        o_ph = ",".join("?" for _ in origin_codes)
        d_ph = ",".join("?" for _ in dest_codes)
        h_ph = ",".join("?" for _ in corridor_hubs)

        sql = f"""
            SELECT
                a.train_number   AS l1_train,
                t1.train_name    AS l1_name,
                t1.type          AS l1_type,
                a.station_code   AS origin_code,
                a.departure_time AS l1_dep,
                b.station_code   AS hub_code,
                b.station_name   AS hub_name,
                b.arrival_time   AS l1_arr,

                c.train_number   AS l2_train,
                t2.train_name    AS l2_name,
                t2.type          AS l2_type,
                c.departure_time AS l2_dep,
                d.station_code   AS dest_code,
                d.arrival_time   AS l2_arr
            FROM stops a
            JOIN stops b
              ON a.train_number = b.train_number
             AND a.sequence < b.sequence
            JOIN stops c
              ON b.station_code = c.station_code
             AND a.train_number != c.train_number
            JOIN stops d
              ON c.train_number = d.train_number
             AND c.sequence < d.sequence
            JOIN trains t1 ON t1.train_number = a.train_number
            JOIN trains t2 ON t2.train_number = c.train_number
            WHERE a.station_code IN ({o_ph})
              AND d.station_code IN ({d_ph})
              AND b.station_code IN ({h_ph})
              AND a.departure_time IS NOT NULL AND a.departure_time != ''
              AND b.arrival_time   IS NOT NULL AND b.arrival_time   != ''
              AND c.departure_time IS NOT NULL AND c.departure_time != ''
              AND d.arrival_time   IS NOT NULL AND d.arrival_time   != ''
            LIMIT 2500
        """

        rows = conn.execute(sql, (*origin_codes, *dest_codes, *corridor_hubs)).fetchall()

    seen: set[tuple[str, str, str]] = set()
    results: list[dict[str, Any]] = []

    for r in rows:
        key = (r["l1_train"], r["hub_code"], r["l2_train"])
        if key in seen:
            continue

        arr_m = _time_to_minutes(r["l1_arr"])
        dep_m = _time_to_minutes(r["l2_dep"])
        if arr_m is None or dep_m is None:
            continue

        buffer_mins = dep_m - arr_m
        if buffer_mins < 0:
            buffer_mins += 1440

        if buffer_mins < min_buffer_mins or buffer_mins > max_buffer_mins:
            continue

        o_pt = coords.get(r["origin_code"])
        h_pt = coords.get(r["hub_code"])
        d_pt = coords.get(r["dest_code"])
        leg1_km = round(_haversine_km(o_pt[0], o_pt[1], h_pt[0], h_pt[1]), 1) if (o_pt and h_pt) else None
        leg2_km = round(_haversine_km(h_pt[0], h_pt[1], d_pt[0], d_pt[1]), 1) if (h_pt and d_pt) else None
        total_km = round((leg1_km or 0) + (leg2_km or 0), 1) if (leg1_km and leg2_km) else None

        seen.add(key)
        results.append({
            "hub_code": r["hub_code"],
            "hub_name": r["hub_name"],
            "total_air_km": total_km,
            "buffer_mins": buffer_mins,
            "transfer_status": _buffer_status(buffer_mins),
            "leg1": {
                "train_number": r["l1_train"],
                "train_name": r["l1_name"],
                "type": r["l1_type"],
                "from_code": r["origin_code"],
                "to_code": r["hub_code"],
                "departure": r["l1_dep"],
                "arrival": r["l1_arr"],
                "est_km": leg1_km,
            },
            "leg2": {
                "train_number": r["l2_train"],
                "train_name": r["l2_name"],
                "type": r["l2_type"],
                "from_code": r["hub_code"],
                "to_code": r["dest_code"],
                "departure": r["l2_dep"],
                "arrival": r["l2_arr"],
                "est_km": leg2_km,
            },
        })

    status_rank = {"SAFE": 0, "TIGHT": 1, "RISKY": 2}
    results.sort(
        key=lambda x: (
            x["total_air_km"] if x["total_air_km"] is not None else 99999,
            status_rank[x["transfer_status"]],
            x["buffer_mins"],
        )
    )

    return {
        "origin": origin,
        "destination": destination,
        "matched_from_codes": origin_codes,
        "matched_to_codes": dest_codes,
        "count": min(len(results), limit),
        "connections": results[:limit],
    }


if __name__ == "__main__":
    print(json.dumps(find_connecting_trains("Udaipur", "Bhopal"), indent=2))