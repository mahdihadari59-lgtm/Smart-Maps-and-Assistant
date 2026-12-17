from __future__ import annotations

import sys
from pathlib import Path

# Ensure local_knowledge package can be imported
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from local_knowledge.engine import KnowledgeGraph
from local_knowledge.bandari_fts import search_bandari_fts


def test_offline_rag():
    print("Initializing Offline Knowledge Graph RAG Engine...")
    kg = KnowledgeGraph()
    print("Graph stats:", kg.counts())

    test_queries = [
        "بندرعباس",
        "تراکم ترافیک",
        "مکان‌های گردشگری",
        "ایمنی جاده",
    ]

    for q in test_queries:
        print(f"\n--- Testing query: '{q}' ---")
        results = kg.search(q, limit=3)
        print(f"Found {len(results)} relevant documents:")
        for r in results:
            print(f"  [{r['score']}] {r['title']} ({r['city'] or 'هرمزگان'})")
            print(f"      {r['content'][:120]}...")

    print("\n--- Testing Bandari FTS5 Dialect Search ---")
    bandari_results = search_bandari_fts("دلتنگی", limit=2)
    print(f"Bandari FTS results for 'دلتنگی': {len(bandari_results)}")
    for item in bandari_results:
        print(f"  Raw: {item['bandari_raw']}")
        print(f"  Meaning: {item['persian_meaning']}")


if __name__ == "__main__":
    test_offline_rag()
