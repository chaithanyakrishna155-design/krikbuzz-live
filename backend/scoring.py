from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import Literal

from database import get_db
from models import Match, Innings, Ball, User
from matches import require_admin

router = APIRouter(
    prefix="/api/scoring",
    tags=["Live Scoring"]
)

MAX_OVERS = 20
MAX_BALLS = MAX_OVERS * 6

class BallCreate(BaseModel):
    batsman: str = Field(min_length=1, max_length=100)
    bowler: str = Field(min_length=1, max_length=100)
    runs: int = Field(default=0, ge=0, le=6)
    extras: int = Field(default=0, ge=0, le=10)
    extra_type: Literal[
        "wide", "no_ball", "bye", "leg_bye"
    ] | None = None
    is_wicket: bool = False
    commentary: str = ""

def format_overs(balls):
    return f"{balls // 6}.{balls % 6}"

def calculate_result(first, second):
    if not first or not second:
        return None

    if second.runs > first.runs:
        return (
            f"{second.batting_team} won by "
            f"{10 - second.wickets} wickets"
        )

    if not second.completed:
        return None

    if first.runs > second.runs:
        return (
            f"{first.batting_team} won by "
            f"{first.runs - second.runs} runs"
        )

    return "Match tied"

# Record a ball
@router.post("/{match_id}/ball", status_code=201)
def add_ball(
    match_id: str,
    data: BallCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).with_for_update().first()

    if not match:
        raise HTTPException(404, "Match not found")

    if match.status != "live":
        raise HTTPException(400, "Match is not live")

    innings = db.query(Innings).filter(
        Innings.match_id == match_id,
        Innings.number == match.current_innings
    ).first()

    if not innings:
        raise HTTPException(404, "Innings not found")

    if innings.completed:
        raise HTTPException(400, "Innings already completed")

    if data.extras > 0 and not data.extra_type:
        raise HTTPException(400, "Extra type required")

    if data.extra_type and data.extras == 0:
        raise HTTPException(400, "Extras must be greater than zero")

    if data.extra_type in ("wide", "bye", "leg_bye") and data.runs:
        raise HTTPException(400, "Invalid batsman runs")

    is_legal = data.extra_type not in ["wide", "no_ball"]

    if data.is_wicket and not is_legal:
        raise HTTPException(
            400, "Wickets on illegal balls are not supported yet"
        )

    legal_balls = innings.legal_balls or 0

    if legal_balls >= MAX_BALLS:
        raise HTTPException(400, "Over limit reached")

    over = legal_balls // 6
    ball_number = legal_balls % 6 + 1

    match.last_seq += 1

    ball = Ball(
        match_id=match_id,
        innings=innings.number,
        seq=match.last_seq,
        over=over,
        ball_number=ball_number,
        batsman=data.batsman,
        bowler=data.bowler,
        runs=data.runs,
        extras=data.extras,
        extra_type=data.extra_type,
        is_wicket=data.is_wicket,
        is_legal=is_legal,
        commentary=data.commentary
    )

    innings.runs = (
        (innings.runs or 0) + data.runs + data.extras
    )

    if data.is_wicket:
        innings.wickets = (innings.wickets or 0) + 1

    if is_legal:
        innings.legal_balls = legal_balls + 1

    if (
        (innings.wickets or 0) >= 10
        or (innings.legal_balls or 0) >= MAX_BALLS
    ):
        innings.completed = True

    result = None
    target = None

    if innings.number == 2:
        first = db.query(Innings).filter(
            Innings.match_id == match_id,
            Innings.number == 1
        ).first()

        if not first:
            raise HTTPException(400, "First innings not found")

        target = first.runs + 1

        if innings.runs >= target:
            innings.completed = True

        if innings.completed:
            match.status = "completed"
            result = calculate_result(first, innings)

    db.add(ball)
    db.commit()

    return {
        "message": "Ball recorded successfully",
        "match_id": match_id,
        "innings": innings.number,
        "runs": innings.runs,
        "wickets": innings.wickets,
        "overs": format_overs(innings.legal_balls or 0),
        "target": target,
        "status": match.status,
        "result": result
    }

# Start second innings
@router.patch("/{match_id}/second-innings")
def start_second_innings(
    match_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).with_for_update().first()

    if not match:
        raise HTTPException(404, "Match not found")

    if match.status != "live":
        raise HTTPException(400, "Match is not live")

    if match.current_innings != 1:
        raise HTTPException(
            400, "Second innings already started"
        )

    first = db.query(Innings).filter(
        Innings.match_id == match_id,
        Innings.number == 1
    ).first()

    if not first:
        raise HTTPException(404, "First innings not found")

    first.completed = True

    second = Innings(
        match_id=match_id,
        number=2,
        batting_team=match.team2,
        runs=0,
        wickets=0,
        legal_balls=0,
        completed=False
    )

    match.current_innings = 2

    db.add(second)
    db.commit()

    return {
        "message": "Second innings started successfully",
        "batting_team": match.team2,
        "target": first.runs + 1,
        "overs_available": MAX_OVERS
    }

# Get live scorecard
@router.get("/{match_id}/scorecard")
def get_scorecard(
    match_id: str,
    db: Session = Depends(get_db)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).first()

    if not match:
        raise HTTPException(404, "Match not found")

    innings_list = db.query(Innings).filter(
        Innings.match_id == match_id
    ).order_by(Innings.number).all()

    scores = []

    for innings in innings_list:
        balls = innings.legal_balls or 0
        runs = innings.runs or 0

        scores.append({
            "innings": innings.number,
            "batting_team": innings.batting_team,
            "runs": runs,
            "wickets": innings.wickets or 0,
            "overs": format_overs(balls),
            "run_rate": round(runs * 6 / balls, 2)
            if balls > 0 else 0,
            "completed": bool(innings.completed)
        })

    target = None
    runs_required = None
    balls_remaining = None
    required_run_rate = None
    result = None

    if len(innings_list) == 2:
        first = innings_list[0]
        second = innings_list[1]

        target = first.runs + 1

        runs_required = max(
            target - second.runs, 0
        )

        balls_remaining = max(
            MAX_BALLS - second.legal_balls, 0
        )

        if runs_required == 0:
            required_run_rate = 0
        elif balls_remaining > 0 and not second.completed:
            required_run_rate = round(
                runs_required * 6 / balls_remaining, 2
            )

        if match.status == "completed":
            result = calculate_result(first, second)

    return {
        "match_id": match.id,
        "team1": match.team1,
        "team2": match.team2,
        "status": match.status,
        "scorecard": scores,
        "target": target,
        "runs_required": runs_required,
        "balls_remaining": balls_remaining,
        "required_run_rate": required_run_rate,
        "result": result
    }

# Get ball-by-ball history
@router.get("/{match_id}/balls")
def get_balls(
    match_id: str,
    db: Session = Depends(get_db)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).first()

    if not match:
        raise HTTPException(404, "Match not found")

    return db.query(Ball).filter(
        Ball.match_id == match_id
    ).order_by(Ball.seq).all()