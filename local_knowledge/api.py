from __future__ import annotations

import os
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

GRAPH_API_URL = os.environ.get(
    "LOCAL_GRAPH_API_URL",
    "http://127.0.0.1:8001/api/graph/search",
)
GRAPH_HEALTH_URL = os.environ.get(
    "LOCAL_GRAPH_HEALTH_URL",
    "http://127.0.0.1:8001/api/health",
)

app = FastAPI(
    title="HDP Offline Knowledge API",
    description="Extractive offline answers grounded in the local knowledge graph.",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class AnswerRequest(BaseModel):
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
async def health() -> dict[str, Any]:
    try:
        async with httpx.AsyncClient(timeout=3) as client:
            response = await client.get(GRAPH_HEALTH_URL)
            response.raise_for_status()
            graph_status = response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise HTTPException(
            status_code=503,
            detail="Knowledge graph is unavailable; start the service on port 8001.",
        ) from error
    return {
        "ok": True,
        "mode": "offline-extractive",
        "service": "knowledge-api",
        "graph": graph_status,
    }


@app.post("/api/knowledge/answer")
async def answer(request: AnswerRequest) -> dict[str, Any]:
    payload = request.model_dump()
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(GRAPH_API_URL, json=payload)
            response.raise_for_status()
            search_result = response.json()
    except httpx.TimeoutException as error:
        raise HTTPException(
            status_code=504,
            detail="The local knowledge graph search timed out.",
        ) from error
    except httpx.HTTPStatusError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Knowledge graph search failed with HTTP {error.response.status_code}.",
        ) from error
    except (httpx.RequestError, ValueError) as error:
        raise HTTPException(
            status_code=503,
            detail="Knowledge graph is unavailable; start the service on port 8001.",
        ) from error

    evidence = search_result.get("documents")
    if not isinstance(evidence, list):
        raise HTTPException(status_code=502, detail="Knowledge graph returned an invalid response.")

    if evidence:
        answer_lines = ["بر پایه اسناد محلی، این شواهد مرتبط پیدا شد:"]
        for index, item in enumerate(evidence[:5], start=1):
            location = f" — {item['city']}" if item.get("city") else ""
            answer_lines.append(
                f"\n{index}. {item['title']}{location}\n{item['content']}"
            )
        answer_text = "\n".join(answer_lines)
    else:
        answer_text = (
            "برای این پرسش در دانش پایه محلی شاهد مرتبطی پیدا نشد. "
            "این پاسخ بدون مدل مولد ساخته شده و از اطلاعات خارج از پایگاه دانش حدس نمی‌زند."
        )

    return {
        "answer": answer_text,
        "mode": "offline",
        "answerType": "extractive",
        "anchorLat": request.lat,
        "anchorLon": request.lon,
        "groundingSources": [],
        "evidence": evidence,
        "retrievedCount": len(evidence),
        "graphCount": search_result.get("count", len(evidence)),
    }
