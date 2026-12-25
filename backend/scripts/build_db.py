import json
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BASE_DIR / "data" / "raw"
DB_PATH = BASE_DIR / "data" / "railvaani.db"

def main():
    if DB_PATH.exists():
        DB_PATH.unlink()  # clean rebuild

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    # 1. Create schema
    cur.executescript("""
        CREATE TABLE stations (
            code TEXT PRIMARY KEY,
            name TEXT,
            state TEXT,
            zone TEXT,
            lat REAL,
            lon REAL
        );

        CREATE TABLE trains (
            train_number TEXT PRIMARY KEY,
            train_name TEXT,
            type TEXT,
            source_code TEXT,
            dest_code TEXT,
            distance_km REAL,
            running_days TEXT
        );

        CREATE TABLE stops (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            train_number TEXT,
            sequence INTEGER,
            station_code TEXT,
            station_name TEXT,
            arrival_time TEXT,
            departure_time TEXT,
            journey_day INTEGER,
            distance REAL
        );
    """)

    # 2. Load stations
    with open(RAW_DIR / "stations.json", "r", encoding="utf-8") as f:
        stations = json.load(f)

    station_rows = []
    for s in stations:
        coords = s.get("coordinates") or {}
        station_rows.append((
            s.get("code"),
            s.get("name"),
            s.get("state"),
            s.get("zone"),
            coords.get("latitude"),
            coords.get("longitude"),
        ))

    cur.executemany(
        "INSERT OR IGNORE INTO stations VALUES (?, ?, ?, ?, ?, ?)",
        station_rows,
    )

    # 3. Load trains + ordered stops
    with open(RAW_DIR / "trains.json", "r", encoding="utf-8") as f:
        trains = json.load(f)

    train_rows = []
    stop_rows = []
    for t in trains:
        num = str(t.get("trainNumber"))
        src = t.get("source") or {}
        dst = t.get("destination") or {}
        rd = t.get("runningDays") or {}
        active_days = ",".join(day for day, runs in rd.items() if runs)

        train_rows.append((
            num,
            t.get("trainName"),
            t.get("type"),
            src.get("code"),
            dst.get("code"),
            t.get("overallDistanceKm"),
            active_days,
        ))

        for stop in t.get("completeOrderedRoute") or []:
            stop_rows.append((
                num,
                stop.get("sequence"),
                stop.get("stationCode"),
                stop.get("stationName"),
                stop.get("arrivalTime"),
                stop.get("departureTime"),
                stop.get("journeyDay"),
                stop.get("distance"),
            ))

    cur.executemany(
        "INSERT OR IGNORE INTO trains VALUES (?, ?, ?, ?, ?, ?, ?)",
        train_rows,
    )
    cur.executemany(
        """INSERT INTO stops
           (train_number, sequence, station_code, station_name,
            arrival_time, departure_time, journey_day, distance)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        stop_rows,
    )

    # 4. Indexes = millisecond lookups instead of full-table scans
    cur.execute("CREATE INDEX idx_stops_station ON stops(station_code)")
    cur.execute("CREATE INDEX idx_stops_train ON stops(train_number)")
    cur.execute("CREATE INDEX idx_stations_name ON stations(name)")

    conn.commit()
    print(f"Stations: {cur.execute('SELECT COUNT(*) FROM stations').fetchone()[0]}")
    print(f"Trains:   {cur.execute('SELECT COUNT(*) FROM trains').fetchone()[0]}")
    print(f"Stops:    {cur.execute('SELECT COUNT(*) FROM stops').fetchone()[0]}")
    print(f"DB size:  {DB_PATH.stat().st_size / (1024 * 1024):.2f} MB")
    conn.close()

if __name__ == "__main__":
    main()