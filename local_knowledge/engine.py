from __future__ import annotations

import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


KNOWLEDGE_PATH = (
    Path(__file__).resolve().parents[1]
    / "public"
    / "assets"
    / "aistudio"
    / "knowledge_base_289393fb.json"
)

_TRANSLATION = str.maketrans(
    {
        "ي": "ی",
        "ى": "ی",
        "ك": "ک",
        "ۀ": "ه",
        "ة": "ه",
        "‌": " ",
        "ـ": "",
        **dict(zip("۰۱۲۳۴۵۶۷۸۹", "0123456789")),
        **dict(zip("٠١٢٣٤٥٦٧٨٩", "0123456789")),
    }
)
_TOKEN_PATTERN = re.compile(r"[a-z0-9\u0600-\u06ff]+", re.IGNORECASE)
_DIACRITICS = re.compile(r"[\u064b-\u065f\u0670]")
_SPLIT_PATTERN = re.compile(r"[,،;؛|]+")
_STOP_WORDS = {
    "از", "با", "به", "برای", "در", "را", "و", "یا", "این", "آن", "یک",
    "کدام", "کدامند", "چیست", "چگونه", "کن", "کنید", "لطفا", "درباره",
    "the", "a", "an", "and", "or", "to", "of", "in", "on", "for", "what",
    "which", "where", "how", "is", "are", "near", "nearby", "tell",
}
_FIELD_WEIGHTS = {
    "title": 3.5,
    "keywords": 2.4,
    "city": 2.0,
    "category": 1.6,
    "topic": 1.3,
    "content": 1.0,
}


def normalize_text(value: Any) -> str:
    normalized = str(value or "").translate(_TRANSLATION).lower()
    return _DIACRITICS.sub("", normalized).strip()


def tokenize(value: Any) -> list[str]:
    return [
        token
        for token in _TOKEN_PATTERN.findall(normalize_text(value))
        if token not in _STOP_WORDS and len(token) > 1
    ]


def _values(value: Any) -> list[str]:
    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]
    if isinstance(value, str):
        return [part.strip() for part in _SPLIT_PATTERN.split(value) if part.strip()]
    return []


def _metadata(document: dict[str, Any]) -> dict[str, Any]:
    value = document.get("metadata")
    return value if isinstance(value, dict) else {}


def _document_fields(document: dict[str, Any]) -> dict[str, list[str]]:
    metadata = _metadata(document)
    keywords = _values(metadata.get("keywords")) + _values(metadata.get("tags"))
    return {
        "title": tokenize(document.get("title")),
        "keywords": tokenize(" ".join(keywords)),
        "city": tokenize(metadata.get("city")),
        "category": tokenize(
            " ".join(
                str(value)
                for value in (metadata.get("category_fa"), document.get("category"))
                if value
            )
        ),
        "topic": tokenize(metadata.get("topic")),
        "content": tokenize(document.get("content")),
    }


def _entity_values(document: dict[str, Any]) -> list[tuple[str, str]]:
    metadata = _metadata(document)
    entities: list[tuple[str, str]] = []
    for kind, raw_value in (
        ("city", metadata.get("city")),
        ("category", metadata.get("category_fa") or document.get("category")),
        ("topic", metadata.get("topic")),
    ):
        for value in _values(raw_value):
            entities.append((kind, value))
    for value in _values(metadata.get("keywords")) + _values(metadata.get("tags")):
        entities.append(("keyword", value))
    return entities


def _safe_float(value: Any) -> float | None:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if math.isfinite(number) else None


def _distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    value = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    return 2 * radius * math.asin(min(1.0, math.sqrt(value)))


class KnowledgeGraph:
    """Loads local documents once and indexes graph entities for offline retrieval."""

    def __init__(self, path: Path = KNOWLEDGE_PATH) -> None:
        with path.open(encoding="utf-8") as file:
            payload = json.load(file)
        raw_documents = payload.get("documents") if isinstance(payload, dict) else None
        if not isinstance(raw_documents, list):
            raise ValueError(f"Knowledge base must contain a documents array: {path}")

        self.documents: list[dict[str, Any]] = []
        self.fields: dict[str, dict[str, list[str]]] = {}
        self.entity_documents: dict[str, set[str]] = defaultdict(set)
        self.document_entities: dict[str, set[str]] = defaultdict(set)
        self.graph_nodes: list[dict[str, str]] = []
        self.graph_edges: list[dict[str, str]] = []
        self._load_documents(raw_documents)
        if not self.documents:
            raise ValueError(f"Knowledge base contains no usable documents: {path}")
        self._build_graph()
        self._build_statistics()

    def _load_documents(self, raw_documents: list[Any]) -> None:
        for index, value in enumerate(raw_documents):
            if not isinstance(value, dict):
                continue
            title = str(value.get("title") or "").strip()
            content = str(value.get("content") or "").strip()
            if not title and not content:
                continue
            metadata = _metadata(value)
            document_id = str(value.get("id") or f"document-{index + 1}")
            document = {
                "id": document_id,
                "title": title or document_id,
                "content": content,
                "metadata": metadata,
                "category": str(value.get("category") or ""),
                "source": str(metadata.get("source") or "HDP knowledge base"),
                "lat": _safe_float(metadata.get("lat")),
                "lon": _safe_float(metadata.get("lon")),
            }
            self.documents.append(document)
            self.fields[document_id] = _document_fields(document)

    def _build_graph(self) -> None:
        nodes: dict[str, dict[str, str]] = {}
        edges: list[dict[str, str]] = []
        for document in self.documents:
            document_id = f"document:{document['id']}"
            nodes[document_id] = {
                "id": document_id,
                "type": "document",
                "label": document["title"],
            }
            for kind, label in _entity_values(document):
                entity_key = normalize_text(label)
                if not entity_key:
                    continue
                entity_id = f"{kind}:{entity_key}"
                nodes.setdefault(
                    entity_id,
                    {"id": entity_id, "type": kind, "label": label},
                )
                edges.append(
                    {
                        "source": document_id,
                        "target": entity_id,
                        "type": f"HAS_{kind.upper()}",
                    }
                )
                self.entity_documents[entity_id].add(document["id"])
                self.document_entities[document["id"]].add(entity_id)
                for token in tokenize(label):
                    self.entity_documents[f"term:{token}"].add(document["id"])
        self.graph_nodes = list(nodes.values())
        self.graph_edges = edges

    def _build_statistics(self) -> None:
        self.document_frequency: dict[str, Counter[str]] = {
            field: Counter() for field in _FIELD_WEIGHTS
        }
        self.average_length: dict[str, float] = {}
        for field in _FIELD_WEIGHTS:
            lengths: list[int] = []
            for fields in self.fields.values():
                tokens = fields[field]
                lengths.append(len(tokens))
                self.document_frequency[field].update(set(tokens))
            self.average_length[field] = sum(lengths) / max(1, len(lengths))

    def counts(self) -> dict[str, int]:
        return {"documents": len(self.documents), "nodes": len(self.graph_nodes), "edges": len(self.graph_edges)}

    def graph_sample(self, limit: int = 100) -> dict[str, Any]:
        return {
            **self.counts(),
            "nodes": self.graph_nodes[:limit],
            "edges": self.graph_edges[:limit],
        }

    def _score(
        self,
        document: dict[str, Any],
        fields: dict[str, list[str]],
        query_terms: set[str],
        anchor: tuple[float, float] | None,
    ) -> float:
        score = 0.0
        total_documents = len(self.documents) + 1
        for field, weight in _FIELD_WEIGHTS.items():
            tokens = fields[field]
            frequencies = Counter(tokens)
            average_length = self.average_length[field] or 1.0
            for term in query_terms:
                frequency = frequencies[term]
                if not frequency:
                    continue
                document_frequency = self.document_frequency[field][term]
                inverse_frequency = math.log(
                    1 + (total_documents - document_frequency + 0.5) / (document_frequency + 0.5)
                )
                denominator = frequency + 1.2 * (
                    0.25 + 0.75 * len(tokens) / average_length
                )
                score += weight * inverse_frequency * frequency * 2.2 / denominator

        document_id = str(document["id"])
        for token in query_terms:
            if document_id in self.entity_documents.get(f"term:{token}", set()):
                score += 0.35

        if anchor:
            lat, lon = _safe_float(document.get("lat")), _safe_float(document.get("lon"))
            if lat is not None and lon is not None:
                distance = _distance_km(anchor[0], anchor[1], lat, lon)
                score += 0.5 / (1 + distance / 25)
        return score

    def search(
        self,
        query: str,
        *,
        lat: float | None = None,
        lon: float | None = None,
        context_records: list[dict[str, Any]] | None = None,
        limit: int = 5,
    ) -> list[dict[str, Any]]:
        query_terms = set(tokenize(query))
        if not query_terms:
            return []
        anchor = (lat, lon) if lat is not None and lon is not None else None
        candidates: list[tuple[dict[str, Any], dict[str, list[str]]]] = [
            (document, self.fields[str(document["id"])]) for document in self.documents
        ]

        for index, record in enumerate((context_records or [])[:100]):
            if not isinstance(record, dict):
                continue
            name = str(record.get("name") or "").strip()
            details = " ".join(
                str(record.get(key) or "")
                for key in ("description", "address")
            ).strip()
            if not name and not details:
                continue
            metadata = {
                "city": str(record.get("city") or ""),
                "keywords": str(record.get("tableName") or ""),
                "category_fa": "",
                "topic": "",
            }
            document = {
                "id": f"workspace-{record.get('id', index)}",
                "sourceId": str(record.get("sourceId") or ""),
                "title": name or str(record.get("sourceId") or "رکورد مکانی"),
                "content": details,
                "metadata": metadata,
                "category": str(record.get("tableName") or "مکان"),
                "source": "workspace",
                "lat": _safe_float(record.get("lat")),
                "lon": _safe_float(record.get("lon")),
                "address": str(record.get("address") or ""),
                "tableName": str(record.get("tableName") or ""),
            }
            candidates.append((document, _document_fields(document)))

        scored: list[tuple[float, dict[str, Any]]] = []
        for document, fields in candidates:
            score = self._score(document, fields, query_terms, anchor)
            if score <= 0:
                continue
            result = {
                "id": str(document["id"]),
                "title": document["title"],
                "content": document["content"],
                "category": document["category"],
                "city": str(document["metadata"].get("city") or ""),
                "source": document["source"],
                "score": round(score, 4),
                "lat": document.get("lat"),
                "lon": document.get("lon"),
                "sourceId": document.get("sourceId", ""),
                "tableName": document.get("tableName", ""),
                "address": document.get("address", ""),
            }
            scored.append((score, result))
        scored.sort(key=lambda item: (-item[0], item[1]["title"]))
        return [result for _, result in scored[:limit]]


knowledge_graph = KnowledgeGraph()
