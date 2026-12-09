"""Utility script to wipe all collections in the WEBCRAFT MongoDB database for a clean start."""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

COLLECTIONS_TO_CLEAR = [
    "users",
    "exchanges",
    "sessions",
    "reviews",
    "skill_requests",
    "safety_reports",
]


async def clear_database():
    client = AsyncIOMotorClient(settings.MONGO_URI)
    db = client[settings.DB_NAME]
    for name in COLLECTIONS_TO_CLEAR:
        result = await db[name].delete_many({})
        print(f"Cleared {result.deleted_count} documents from '{name}'.")
    client.close()


if __name__ == "__main__":
    asyncio.run(clear_database())
