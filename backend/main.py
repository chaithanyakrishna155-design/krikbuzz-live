
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine
import models

from auth import router as auth_router
from matches import router as matches_router
from scoring import router as scoring_router
from live import router as live_router
from predictions import router as predictions_router
from user_predictions import router as user_predictions_router
from chatbot import router as chatbot_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Krikbuzz Live",
    description="AI-powered live cricket match centre",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)
app.include_router(matches_router)
app.include_router(scoring_router)
app.include_router(live_router)
app.include_router(predictions_router)
app.include_router(user_predictions_router)
app.include_router(chatbot_router)


@app.get("/")
def home():
    return {"message": "Welcome to Krikbuzz Live"}


@app.get("/api/health")
def health():
    return {"status": "ok"}
