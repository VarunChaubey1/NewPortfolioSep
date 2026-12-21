"""Replay-safe imports with deterministic, synthetic test records."""
from pathlib import Path
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("""CREATE TABLE orders(
    order_id TEXT PRIMARY KEY, order_day TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK (amount >= 0), version INTEGER NOT NULL
)""")
initial = [("A", "2026-01-01", 400, 1), ("B", "2026-01-01", 600, 1)]
query = Path(__file__).with_name("daily.sql").read_text()


def sync(batch, expected):
    with db:
        db.executemany("""INSERT INTO orders VALUES (?, ?, ?, ?)
            ON CONFLICT(order_id) DO UPDATE SET
              order_day = excluded.order_day, amount = excluded.amount,
              version = excluded.version
            WHERE excluded.version > orders.version""", batch)
        actual = db.execute(query).fetchall()
        if actual != [("2026-01-01", 2, expected)]:
            raise ValueError(f"Reconciliation failed: {actual}")
    print(actual)


sync(initial, 1000)
sync(initial, 1000)
sync([("B", "2026-01-01", 650, 2)], 1050)
sync(initial, 1050)
db.close()
