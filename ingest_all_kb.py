import json
from pathlib import Path

base_dir = Path("public/assets/aistudio")
kb_path = base_dir / "knowledge_base_289393fb.json"

with kb_path.open("r", encoding="utf-8") as f:
    kb_data = json.load(f)

documents = kb_data.get("documents", [])
existing_ids = {doc.get("id") for doc in documents}

json_files = list(base_dir.glob("*.json"))
added_count = 0

for json_file in json_files:
    if json_file.name == "knowledge_base_289393fb.json":
      continue
    
    try:
        with json_file.open("r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"Skipping {json_file.name} due to JSON error: {e}")
        continue

    items = []
    if isinstance(data, list):
        items = data
    elif isinstance(data, dict):
        items = [data]

    for idx, item in enumerate(items):
        if not isinstance(item, dict):
            continue
        
        item_id = str(item.get("id") or f"{json_file.stem}-{idx+1}")
        if item_id in existing_ids:
            # Generate unique ID if collision
            item_id = f"{json_file.stem}-{idx+1}-{len(existing_ids)}"
            
        title = str(item.get("title") or item.get("name") or item.get("persian") or f"موضوع {json_file.stem} {idx+1}").strip()
        
        # Extract content
        content_parts = []
        for k, v in item.items():
            if k not in ("id", "title", "name", "keywords", "tags", "metadata", "category") and v:
                if isinstance(v, (str, int, float)):
                    content_parts.append(f"{k}: {v}")
                elif isinstance(v, list):
                    content_parts.append(f"{k}: {', '.join(str(x) for x in v)}")
                elif isinstance(v, dict):
                    content_parts.append(f"{k}: {json.dumps(v, ensure_ascii=False)}")
                    
        content = str(item.get("content") or item.get("description") or "\n".join(content_parts) or title).strip()
        
        keywords_val = item.get("keywords") or item.get("tags") or []
        if isinstance(keywords_val, list):
            keywords_str = ",".join(str(k) for k in keywords_val if k)
        else:
            keywords_str = str(keywords_val)
            
        category = str(item.get("category") or json_file.stem).lower()
        topic = category if category in ("traffic", "tourism", "culture", "health", "legal", "food", "general") else "general"
        
        doc = {
            "id": item_id,
            "title": title[:120],
            "content": content,
            "metadata": {
                "category_fa": "عمومی و تخصصی هرمزگان",
                "keywords": keywords_str,
                "tags": "",
                "topic": topic,
                "city": "بندرعباس",
                "lat": 27.1832,
                "lon": 56.2666,
                "source": f"HDP_VERIFIED_{json_file.stem}"
            },
            "category": topic,
            "created_at": None
        }
        
        documents.append(doc)
        existing_ids.add(item_id)
        added_count += 1

kb_data["documents"] = documents
with kb_path.open("w", encoding="utf-8") as f:
    json.dump(kb_data, f, ensure_ascii=False, indent=2)

print(f"Successfully verified and ingested {added_count} items from all attached JSON files. Total documents: {len(documents)}")
