from __future__ import annotations

import json
from pathlib import Path

KB_PATH = Path("public") / "assets" / "aistudio" / "knowledge_base_289393fb.json"

HISTORICAL_DOCUMENTS = [
    {
        "id": "hist_hormuz_001",
        "title": "تاریخچه جزیره هرمز و قلعه پرتغالی‌ها",
        "content": "جزیره هرمز در تنگه هرمز واقع شده و به دلیل موقعیت استراتژیک کلیدی، در قرن شانزدهم میلادی (سال ۱۵۰۷ میلادی) به تصرف آلبوکورک پرتغالی درآمد. قلعه پرتغالی‌ها در هرمز به عنوان مهم‌ترین دژ نظامی استعماری در خلیج فارس ساخته شد. این قلعه دارای انبارهای مهمات، کلیسا، زندان و آب‌انبار بزرگ است. در سال ۱۶۲۲ میلادی (فرمانروایی شاه عباس صفوی و با یاری امام‌قلی خان)، نیروهای ایرانی موفق شدند هرمز و قلعه پرتغالی‌ها را پس از بیش از یک قرن اشغال آزاد کنند.",
        "metadata": {
            "category_fa": "تاریخ و میراث",
            "keywords": "هرمز,پرتغالی‌ها,شاه عباس,قلعه هرمز,تاریخ",
            "tags": "تاریخ هرمزگان,استعمار,صفویه",
            "topic": "history",
            "city": "جزیره هرمز",
            "lat": 27.0642,
            "lon": 56.4622,
            "source": "HDP Historical RAG Expansion"
        },
        "category": "history",
        "created_at": "2026-12-19"
    },
    {
        "id": "hist_gamberon_002",
        "title": "تاریخچه گمبرون و بندرعباس در دوران صفویه",
        "content": "شهر بندرعباس در گذشته بندر کوچکی به نام 'گمبرون' (به معنای بندر خرچنگ یا بندر گمبرون) بود. در دوران شاه عباس صفوی، با توجه به اهمیت تجارت ابریشم و نزدیکی به تنگه هرمز، این بندر به نام 'بندرعباس' تغییر نام یافت. شرکت هند شرقی هلند و بریتانیا در گمبرون کاروانسراها و دفاتر تجاری احداث کردند. این بندر به مرکز اصلی صادرات و واردات خلیج فارس و ارتباط با هندوستان و اروپا تبدیل شد.",
        "metadata": {
            "category_fa": "تاریخ و تجارت",
            "keywords": "گمبرون,بندرعباس,شاه عباس,هلند,بریتانیا,تاریخ",
            "tags": "تاریخ بندرعباس,تجارت کهن",
            "topic": "history",
            "city": "بندرعباس",
            "lat": 27.1832,
            "lon": 56.2666,
            "source": "HDP Historical RAG Expansion"
        },
        "category": "history",
        "created_at": "2026-12-19"
    },
    {
        "id": "hist_lengeh_003",
        "title": "بندر لنگه مروارید خلیج فارس و عمارت‌های تاریخی",
        "content": "بندر لنگه در دوران قاجار مرکز تجارت مروارید خلیج فارس و بندر اصلی تبادلات تجاری با کشورهای عربی حاشیه خلیج فارس و هند بود. معماری باشکوه بندر لنگه شامل بادگیرهای بلند، عمارت‌های اعیانی (مانند عمارت فکری)، مساجد تاریخی (مسجد ملک بن عباس) و بازار سنتی مساح است که نشان‌دهنده رونق اقتصادی و فرهنگی دیرین این بندر ساحلی است.",
        "metadata": {
            "category_fa": "تاریخ و معماری",
            "keywords": "بندر لنگه,مروارید,عمارت فکری,بادگیر,قاجار",
            "tags": "بندر لنگه,معماری سنتی",
            "topic": "history",
            "city": "بندر لنگه",
            "lat": 26.5579,
            "lon": 54.8807,
            "source": "HDP Historical RAG Expansion"
        },
        "category": "history",
        "created_at": "2026-12-19"
    },
    {
        "id": "hist_lengeh_004",
        "title": "هنر ثبت جهانی لنج‌سازی سنتی در هرمزگان",
        "content": "لنج‌سازی سنتی (ساخت شناورهای چوبی لنج یا جالبوت) یکی از صنایع دستی و میراث ناملموس باستانی خلیج فارس است که در سال ۲۰۱۱ در فهرست میراث فرهنگی ناملموس یونسکو (یونسکو) به ثبت رسید. استادکاران لنج‌ساز در قشم، بندرلنگه و سیریک بدون نقشه‌های مکتوب و بر اساس دانش سینه به سینه، این کشتی‌های چوبی اقیانوس‌پیما را برای سفرهای تجاری و صیادی می‌ساختند.",
        "metadata": {
            "category_fa": "میراث ناملموس",
            "keywords": "لنج‌سازی,یونسکو,شناور چوبی,جالبوت,دریانوردی",
            "tags": "میراث جهانی,صنایع دستی",
            "topic": "history",
            "city": "بندر لنگه",
            "lat": 26.5579,
            "lon": 54.8807,
            "source": "HDP Historical RAG Expansion"
        },
        "category": "history",
        "created_at": "2026-12-19"
    }
]

def main():
    if not KB_PATH.exists():
        print("Knowledge base file not found:", KB_PATH)
        return

    with KB_PATH.open("r", encoding="utf-8") as f:
        data = json.load(f)

    documents = data.get("documents", [])
    
    # Check if history docs already added
    existing_ids = {d.get("id") for d in documents}
    added_count = 0
    for doc in HISTORICAL_DOCUMENTS:
        if doc["id"] not in existing_ids:
            documents.insert(0, doc)
            added_count += 1

    data["documents"] = documents

    with KB_PATH.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"Successfully added {added_count} historical documents to RAG knowledge base.")

if __name__ == "__main__":
    main()
