
import asyncio

from fastapi import (
    APIRouter,
    WebSocket,
    WebSocketDisconnect,
)

from fastapi.concurrency import run_in_threadpool

from database import SessionLocal
from models import Match
from scoring import get_scorecard


router = APIRouter(tags=["Real-Time Updates"])


def load_scorecard(match_id):
    db = SessionLocal()

    try:
        match = (
            db.query(Match)
            .filter(Match.id == match_id)
            .first()
        )

        if not match:
            return None

        return get_scorecard(match_id, db)

    finally:
        db.close()


@router.websocket("/ws/matches/{match_id}")
async def live_match(
    websocket: WebSocket,
    match_id: str
):
    await websocket.accept()

    previous_score = None

    try:
        while True:

            score = await run_in_threadpool(
                load_scorecard,
                match_id
            )

            if score is None:
                await websocket.send_json({
                    "error": "Match not found"
                })

                await websocket.close(code=1008)
                return

            # Send updates only when scores change

            if score != previous_score:
                await websocket.send_json(score)
                previous_score = score

            # Close connection when match ends

            if score["status"] == "completed":
                await websocket.close(code=1000)
                return

            # Detect client disconnection

            try:
                event = await asyncio.wait_for(
                    websocket.receive(),
                    timeout=1.0
                )

                if event["type"] == "websocket.disconnect":
                    return

            except asyncio.TimeoutError:
                pass

    except (WebSocketDisconnect, OSError):
        return
