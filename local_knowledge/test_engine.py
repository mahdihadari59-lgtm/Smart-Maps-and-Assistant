from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from local_knowledge.engine import KnowledgeGraph, normalize_text, tokenize


class KnowledgeGraphTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.path = Path(self.temp_dir.name) / "knowledge.json"
        self.path.write_text(
            json.dumps(
                {
                    "documents": [
                        {
                            "id": "market-1",
                            "title": "بازار سنتی بندرعباس",
                            "content": "بازار تاریخی و مرکز فروش ادویه در بندرعباس.",
                            "category": "shopping",
                            "metadata": {
                                "city": "بندرعباس",
                                "keywords": "بازار, ادویه",
                                "category_fa": "خرید",
                                "source": "test",
                            },
                        },
                        {
                            "id": "school-1",
                            "title": "مدرسه نمونه",
                            "content": "مرکز آموزشی در میناب.",
                            "category": "education",
                            "metadata": {
                                "city": "میناب",
                                "keywords": "مدرسه, آموزش",
                                "category_fa": "آموزش",
                                "source": "test",
                            },
                        },
                    ]
                },
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )
        self.graph = KnowledgeGraph(self.path)

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def test_normalizes_arabic_letters_and_persian_digits(self) -> None:
        self.assertEqual(normalize_text("كِشْتِي ۱۲"), "کشتی 12")
        self.assertIn("کیشتی", tokenize("كیشتی"))

    def test_search_ranks_matching_document_and_graph_has_city_edges(self) -> None:
        matches = self.graph.search("بازار ادویه بندرعباس")
        self.assertEqual(matches[0]["id"], "market-1")
        self.assertGreater(matches[0]["score"], 0)
        self.assertTrue(any(node["type"] == "city" for node in self.graph.graph_nodes))
        self.assertTrue(any(edge["type"] == "HAS_CITY" for edge in self.graph.graph_edges))

    def test_query_without_local_evidence_returns_no_results(self) -> None:
        self.assertEqual(self.graph.search("astronomy telescope"), [])

    def test_workspace_records_can_be_searched_without_persisting_them(self) -> None:
        matches = self.graph.search(
            "پارک ساحلی",
            context_records=[
                {
                    "id": 8,
                    "sourceId": "POI-8",
                    "name": "پارک ساحلی",
                    "description": "فضای پیاده‌روی",
                    "tableName": "pois",
                    "city": "قشم",
                    "lat": 26.9,
                    "lon": 56.2,
                }
            ],
        )
        self.assertEqual(matches[0]["source"], "workspace")
        self.assertEqual(matches[0]["sourceId"], "POI-8")
        self.assertEqual(self.graph.counts()["documents"], 2)


if __name__ == "__main__":
    unittest.main()
