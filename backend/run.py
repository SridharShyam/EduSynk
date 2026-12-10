import os
import uvicorn
from app.core.config import settings

if __name__ == "__main__":
    is_dev = os.getenv("ENVIRONMENT", "development").lower() == "development"
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=is_dev)
