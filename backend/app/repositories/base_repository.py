from typing import Any, Dict, List, Optional, Sequence
from fastapi import HTTPException
from app.db.mongodb import get_database
from app.utils.bson_util import fix_id


class BaseRepository:
    """Generic async MongoDB repository eliminating repetitive CRUD/404/fix_id boilerplate.

    Open for extension via subclassing or new instances; closed for modification.
    """

    def __init__(
        self,
        collection_name: str,
        id_fields: Sequence[str] = ("id",),
        default_projection: Optional[Dict[str, int]] = None,
    ) -> None:
        self.collection_name = collection_name
        self.id_fields = tuple(id_fields)
        self.default_projection = default_projection

    def _collection(self):
        return get_database()[self.collection_name]

    def _key_filter(self, key: str) -> Dict[str, Any]:
        if len(self.id_fields) == 1:
            return {self.id_fields[0]: key}
        return {"$or": [{field: key} for field in self.id_fields]}

    async def find_many(
        self,
        query: Optional[Dict[str, Any]] = None,
        limit: int = 100,
        projection: Optional[Dict[str, int]] = None,
    ) -> List[Dict[str, Any]]:
        proj = projection if projection is not None else self.default_projection
        docs = await self._collection().find(query or {}, proj).to_list(length=limit)
        return fix_id(docs)

    async def find_one(
        self,
        query: Dict[str, Any],
        projection: Optional[Dict[str, int]] = None,
    ) -> Optional[Dict[str, Any]]:
        proj = projection if projection is not None else self.default_projection
        doc = await self._collection().find_one(query, proj)
        return fix_id(doc) if doc else None

    async def find_by_key(
        self,
        key: str,
        projection: Optional[Dict[str, int]] = None,
    ) -> Optional[Dict[str, Any]]:
        return await self.find_one(self._key_filter(key), projection=projection)

    async def get_by_key_or_404(
        self,
        key: str,
        not_found_detail: str = "Resource not found.",
        projection: Optional[Dict[str, int]] = None,
    ) -> Dict[str, Any]:
        doc = await self.find_by_key(key, projection=projection)
        if not doc:
            raise HTTPException(status_code=404, detail=not_found_detail)
        return doc

    async def insert(self, document: Dict[str, Any]) -> Dict[str, Any]:
        res = await self._collection().insert_one(document)
        document["_id"] = str(res.inserted_id)
        document["id"] = str(res.inserted_id)
        return fix_id(document)

    async def update_by_key(
        self,
        key: str,
        update_ops: Dict[str, Any],
        not_found_detail: str = "Resource not found.",
    ) -> Dict[str, Any]:
        res = await self._collection().update_one(self._key_filter(key), update_ops)
        if res.matched_count == 0:
            raise HTTPException(status_code=404, detail=not_found_detail)
        return await self.get_by_key_or_404(key, not_found_detail=not_found_detail)


# Pre-configured domain repositories
users_repo = BaseRepository("users", id_fields=("userId", "id"), default_projection={"password": 0})
skills_repo = BaseRepository("skills", id_fields=("skillId", "id"))
exchanges_repo = BaseRepository("exchanges", id_fields=("exchangeId", "id"))
sessions_repo = BaseRepository("sessions", id_fields=("sessionId", "id"))
reviews_repo = BaseRepository("reviews", id_fields=("reviewId", "id"))
