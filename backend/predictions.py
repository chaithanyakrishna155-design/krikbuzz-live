import math

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Match, Innings
from scoring import MAX_BALLS, calculate_result


router = APIRouter(
    prefix="/api/predictions",
    tags=["Match Predictions"]
)


@router.get("/{match_id}")
def predict_match(
    match_id: str,
    db: Session = Depends(get_db)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).first()

    if not match:
        raise HTTPException(404, "Match not found")

    innings = db.query(Innings).filter(
        Innings.match_id == match_id
    ).order_by(Innings.number).all()

    team1_probability = 50.0
    team2_probability = 50.0

    projected_score = None
    required_run_rate = None
    current_run_rate = 0
    target = None
    runs_required = None
    balls_remaining = None
    result = None

    analysis = "Match has not started"

    if innings:
        current = innings[-1]

        runs = current.runs or 0
        wickets = current.wickets or 0
        balls = current.legal_balls or 0

        balls_remaining = max(MAX_BALLS - balls, 0)

        if balls > 0:
            current_run_rate = runs * 6 / balls

        # Starting assumption: 8 runs per over
        estimated_rate = (runs + 24) / (balls + 18)

        wicket_factor = max(0.2, 1 - wickets * 0.07)

        projected_score = round(
            runs + estimated_rate
            * balls_remaining * wicket_factor
        )

        if current.completed:
            projected_score = runs

        if current.number == 1:
            analysis = (
                f"{current.batting_team} has scored "
                f"{runs} runs for {wickets} wickets. "
                f"Projected score: {projected_score}."
            )

        elif current.number == 2:
            first = innings[0]

            target = first.runs + 1
            runs_required = max(target - runs, 0)

            if balls_remaining > 0:
                required_run_rate = (
                    runs_required * 6 / balls_remaining
                )

            expected_runs = (
                estimated_rate
                * balls_remaining
                * wicket_factor
            )

            difference = expected_runs - runs_required

            scale = max(
                5, math.sqrt(balls_remaining) * 2
            )

            value = max(-60, min(60, difference / scale))

            team2_probability = round(
                100 / (1 + math.exp(-value)), 2
            )

            team1_probability = round(
                100 - team2_probability, 2
            )

            analysis = (
                f"{current.batting_team} needs "
                f"{runs_required} runs from "
                f"{balls_remaining} balls."
            )

    if match.status == "completed":
        if len(innings) == 2:
            result = calculate_result(
                innings[0], innings[1]
            )

            if innings[1].runs > innings[0].runs:
                team1_probability = 0
                team2_probability = 100

            elif innings[0].runs > innings[1].runs:
                team1_probability = 100
                team2_probability = 0

            else:
                team1_probability = 50
                team2_probability = 50

        analysis = result or "Match completed"

    return {
        "match_id": match.id,
        "status": match.status,
        "team1": match.team1,
        "team2": match.team2,
        "win_probability": {
            match.team1: team1_probability,
            match.team2: team2_probability
        },
        "current_run_rate": round(current_run_rate, 2),
        "projected_score": projected_score,
        "target": target,
        "runs_required": runs_required,
        "balls_remaining": balls_remaining,
        "required_run_rate": (
            round(required_run_rate, 2)
            if required_run_rate is not None
            else None
        ),
        "analysis": analysis,
        "result": result,
        "prediction_method": "Statistical heuristic"
    }