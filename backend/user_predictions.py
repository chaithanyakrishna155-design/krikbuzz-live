from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from models import Match, Innings, Ball, Prediction, User
from auth import get_current_user
from scoring import MAX_OVERS


router = APIRouter(
    prefix="/api/user-predictions",
    tags=["User Predictions"]
)


class PredictionCreate(BaseModel):
    match_id: str
    over: int = Field(ge=1, le=MAX_OVERS)
    bucket: Literal["0-5", "6-10", "11-15", "16+"]


def get_bucket(runs):
    if runs <= 5:
        return "0-5"

    if runs <= 10:
        return "6-10"

    if runs <= 15:
        return "11-15"

    return "16+"


def settle_predictions(db, match_id):
    match = db.query(Match).filter(
        Match.id == match_id
    ).with_for_update().first()

    if not match:
        raise HTTPException(404, "Match not found")

    pending = db.query(Prediction).filter(
        Prediction.match_id == match_id,
        Prediction.settled == False
    ).all()

    for prediction in pending:

        innings = db.query(Innings).filter(
            Innings.match_id == match_id,
            Innings.number == prediction.innings
        ).first()

        if not innings:
            continue

        legal_balls = innings.legal_balls or 0

        if legal_balls < prediction.over * 6:

            if innings.completed:
                prediction.points = 0
                prediction.settled = True

            continue

        balls = db.query(Ball).filter(
            Ball.match_id == match_id,
            Ball.innings == prediction.innings,
            Ball.over == prediction.over - 1
        ).all()

        total_runs = sum(
            (ball.runs or 0) + (ball.extras or 0)
            for ball in balls
        )

        actual_bucket = get_bucket(total_runs)

        prediction.points = (
            10 if prediction.bucket == actual_bucket else 0
        )

        prediction.settled = True

    db.commit()


@router.post("/", status_code=201)
def create_prediction(
    data: PredictionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    match = db.query(Match).filter(
        Match.id == data.match_id
    ).with_for_update().first()

    if not match:
        raise HTTPException(404, "Match not found")

    if match.status != "live":
        raise HTTPException(400, "Match is not live")

    innings = db.query(Innings).filter(
        Innings.match_id == match.id,
        Innings.number == match.current_innings
    ).first()

    if not innings or innings.completed:
        raise HTTPException(400, "No active innings")

    legal_balls = innings.legal_balls or 0

    if legal_balls > (data.over - 1) * 6:
        raise HTTPException(400, "Over has already started")

    existing_ball = db.query(Ball).filter(
        Ball.match_id == match.id,
        Ball.innings == innings.number,
        Ball.over == data.over - 1
    ).first()

    if existing_ball:
        raise HTTPException(400, "Over has already started")

    existing = db.query(Prediction).filter(
        Prediction.user_id == user.id,
        Prediction.match_id == match.id,
        Prediction.innings == innings.number,
        Prediction.over == data.over
    ).first()

    if existing:
        raise HTTPException(
            400, "Prediction already submitted"
        )

    prediction = Prediction(
        user_id=user.id,
        match_id=match.id,
        innings=innings.number,
        over=data.over,
        bucket=data.bucket,
        points=0,
        settled=False
    )

    db.add(prediction)
    db.commit()
    db.refresh(prediction)

    return {
        "message": "Prediction submitted successfully",
        "prediction_id": prediction.id,
        "match_id": match.id,
        "innings": prediction.innings,
        "over": prediction.over,
        "bucket": prediction.bucket,
        "points": prediction.points,
        "settled": prediction.settled
    }


@router.get("/my/{match_id}")
def my_predictions(
    match_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    settle_predictions(db, match_id)

    predictions = db.query(Prediction).filter(
        Prediction.user_id == user.id,
        Prediction.match_id == match_id
    ).order_by(
        Prediction.innings,
        Prediction.over
    ).all()

    return {
        "user": user.name,
        "total_points": sum(
            p.points or 0 for p in predictions
        ),
        "predictions": [
            {
                "id": p.id,
                "innings": p.innings,
                "over": p.over,
                "bucket": p.bucket,
                "points": p.points,
                "settled": bool(p.settled)
            }
            for p in predictions
        ]
    }


@router.get("/leaderboard/{match_id}")
def leaderboard(
    match_id: str,
    db: Session = Depends(get_db)
):
    settle_predictions(db, match_id)

    results = db.query(
        User.id,
        User.name,
        func.sum(Prediction.points).label("total_points"),
        func.count(Prediction.id).label("total_predictions")
    ).join(
        Prediction,
        Prediction.user_id == User.id
    ).filter(
        Prediction.match_id == match_id
    ).group_by(
        User.id,
        User.name
    ).order_by(
        func.sum(Prediction.points).desc(),
        User.id.asc()
    ).all()

    return {
        "match_id": match_id,
        "leaderboard": [
            {
                "rank": index + 1,
                "user_id": row.id,
                "name": row.name,
                "total_points": int(row.total_points or 0),
                "total_predictions": row.total_predictions
            }
            for index, row in enumerate(results)
        ]
    }