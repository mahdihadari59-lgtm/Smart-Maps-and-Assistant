from __future__ import annotations

import re
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "hormozgan_offline_rag.db"


def normalize_bandari(text: str) -> str:
    # حذف اعراب (فتحه، کسره، ضمه، تشدید و...) برای جستجوی دقیق‌تر
    text = re.sub(r'[\u064B-\u065F\u0670]', '', text)
    # یکسان‌سازی حروف عربی و فارسی
    text = text.replace('ي', 'ی').replace('ك', 'ک').replace('ۀ', 'ه')
    return text.strip()


def init_bandari_db(db_path: Path = DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # ایجاد جدول مجازی FTS5 برای جستجوی فوق‌سریع و آفلاین
    cursor.execute("""
    CREATE VIRTUAL TABLE IF NOT EXISTS bandari_rag_fts USING fts5(
        chunk_id UNINDEXED,
        bandari_raw,
        bandari_normalized,
        persian_meaning,
        keywords,
        tokenize='unicode61'
    );
    """)
    conn.commit()
    return conn


def seed_sample_data(conn: sqlite3.Connection | None = None) -> None:
    close_conn = False
    if conn is None:
        conn = init_bandari_db()
        close_conn = True

    cursor = conn.cursor()
    
    # نمونه داده برای درج در دیتابیس
    sample_data = [
        (
            'bnd_001',
            'اَگَه دِلُم تَنگِن، اَگَه چِشُم تَرِن / ای هَمَه دُوری اَز تِه سَرِن',
            normalize_bandari(
                'اَگَه دِلُم تَنگِن، اَگَه چِشُم تَرِن / ای هَمَه دُوری اَز تِه سَرِن'
            ),
            'اگر دلم تنگ است و اگر چشمم گریان است، همه این دوری از توست',
            'دلتنگی دوری چشم گریان ابراهیم منصفی عاشقانه',
        ),
        (
            'bnd_002',
            'عَطایِ دِلُم تَنگِن اَبازُوک / کُجا رَفتِه اُن دُوستِ دل‌سُوز و دُلسُوک',
            normalize_bandari(
                'عَطایِ دِلُم تَنگِن اَبازُوک / کُجا رَفتِه اُن دُوستِ دل‌سُوز و دُلسُوک'
            ),
            'آوای دلم باز هم تنگ است؛ کجاست آن دوست دلسوز؟',
            'دلتنگی دوست بندرعباس شعر محلی',
        ),
        (
            'bnd_003',
            'شُرکا و مَواس، نَو و لنجِ چُوبی / مَواسِ دریایی و هوایِ خوبِ جنوبی',
            normalize_bandari(
                'شُرکا و مَواس، نَو و لنجِ چُوبی / مَواسِ دریایی و هوایِ خوبِ جنوبی'
            ),
            'موج و دریا، لنج چوبی و هوای دلپذیر جنوبی',
            'دریا لنج ساحل جنوب بندرعباس',
        ),
    ]

    try:
        cursor.executemany(
            'INSERT OR IGNORE INTO bandari_rag_fts VALUES (?, ?, ?, ?, ?)',
            sample_data,
        )
        conn.commit()
    finally:
        if close_conn:
            conn.close()


def search_bandari_fts(query: str, limit: int = 5) -> list[dict[str, Any]]:
    conn = init_bandari_db()
    cursor = conn.cursor()
    normalized_q = normalize_bandari(query)
    
    # FTS5 match query
    try:
        cursor.execute(
            """
            SELECT chunk_id, bandari_raw, persian_meaning, keywords
            FROM bandari_rag_fts
            WHERE bandari_rag_fts MATCH ?
            LIMIT ?
            """,
            (normalized_q, limit),
        )
        rows = cursor.fetchall()
    except sqlite3.OperationalError:
        # Fallback to LIKE if FTS syntax query fails
        cursor.execute(
            """
            SELECT chunk_id, bandari_raw, persian_meaning, keywords
            FROM bandari_rag_fts
            WHERE bandari_normalized LIKE ? OR persian_meaning LIKE ?
            LIMIT ?
            """,
            (f"%{normalized_q}%", f"%{query}%", limit),
        )
        rows = cursor.fetchall()
    finally:
        conn.close()

    results = []
    for row in rows:
        results.append({
            "chunk_id": row[0],
            "bandari_raw": row[1],
            "persian_meaning": row[2],
            "keywords": row[3],
        })
    return results


if __name__ == "__main__":
    seed_sample_data()
    print("Bandari FTS5 database initialized and seeded successfully.")
