from __future__ import annotations

import sqlite3
from pathlib import Path
from typing import Any

MASTER_DB_PATH = Path("hormozgan_geo_project") / "hormozgan_data" / "hormozgan_master_final.db"


def get_master_connection(db_path: Path | str = MASTER_DB_PATH) -> sqlite3.Connection | None:
    path = Path(db_path)
    if not path.exists():
        # Fallback or create parent dirs if intended
        path.parent.mkdir(parents=True, exist_ok=True)
    try:
        conn = sqlite3.connect(path)
        conn.row_factory = sqlite3.Row
        return conn
    except Exception:
        return None


def inspect_master_tables(db_path: Path | str = MASTER_DB_PATH) -> list[str]:
    conn = get_master_connection(db_path)
    if not conn:
        return []
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [row[0] for row in cursor.fetchall()]
        return tables
    finally:
        conn.close()


def query_master_entities(query_text: str, limit: int = 10) -> list[dict[str, Any]]:
    conn = get_master_connection()
    if not conn:
        return []
    try:
        cursor = conn.cursor()
        # Check if tables exist
        tables = inspect_master_tables()
        results = []
        if "knowledge_nodes" in tables:
            cursor.execute(
                """
                SELECT id, label, type, description 
                FROM knowledge_nodes 
                WHERE label LIKE ? OR description LIKE ? 
                LIMIT ?
                """,
                (f"%{query_text}%", f"%{query_text}%", limit),
            )
            for row in cursor.fetchall():
                results.append(dict(row))
        return results
    except Exception:
        return []
    finally:
        conn.close()


if __name__ == "__main__":
    print("Master DB path configured:", MASTER_DB_PATH.resolve())
    print("Existing tables:", inspect_master_tables())
