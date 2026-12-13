from __future__ import annotations

from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, field_validator

from .engine import knowledge_graph

app = FastAPI(
    title="HDP Local Knowledge Graph",
    description="Offline graph index and BM25 retrieval for the local Hormozgan knowledge base.",
    version="1.0.0",
)


class GraphSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lon: float | None = Field(default=None, ge=-180, le=180)
    context_records: list[dict[str, Any]] = Field(default_factory=list, max_length=100)
    limit: int = Field(default=5, ge=1, le=10)

    @field_validator("query")
    @classmethod
    def query_must_not_be_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Query must not be blank.")
        return cleaned


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"ok": True, "service": "knowledge-graph", **knowledge_graph.counts()}


@app.get("/api/graph")
def graph(limit: int = 100) -> dict[str, Any]:
    if not 1 <= limit <= 1000:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 1000")
    return knowledge_graph.graph_sample(limit)


@app.post("/api/graph/search")
def search(request: GraphSearchRequest) -> dict[str, Any]:
    documents = knowledge_graph.search(
        request.query,
        lat=request.lat,
        lon=request.lon,
        context_records=request.context_records,
        limit=request.limit,
    )
    return {
        "query": request.query,
        "count": len(documents),
        "documents": documents,
    }
