from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Match, Innings, User
from auth import get_current_user


router = APIRouter(
    prefix="/api/matches",
    tags=["Matches"]
)


class MatchCreate(BaseModel):
    team1: str = Field(min_length=1, max_length=100)
    team2: str = Field(min_length=1, max_length=100)


def require_admin(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )
    return user


# Create a new match
@router.post("/", status_code=201)
def create_match(
    data: MatchCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    team1 = data.team1.strip()
    team2 = data.team2.strip()

    if not team1 or not team2:
        raise HTTPException(
            status_code=400,
            detail="Team names cannot be empty"
        )

    if team1.lower() == team2.lower():
        raise HTTPException(
            status_code=400,
            detail="Teams must be different"
        )

    match = Match(
        id=str(uuid4()),
        team1=team1,
        team2=team2,
        status="upcoming",
        current_innings=0,
        last_seq=0
    )

    db.add(match)
    db.commit()
    db.refresh(match)

    return match


# Get all matches
@router.get("/")
def get_matches(db: Session = Depends(get_db)):
    return db.query(Match).order_by(
        Match.created_at.desc()
    ).all()


# Get a particular match
@router.get("/{match_id}")
def get_match(
    match_id: str,
    db: Session = Depends(get_db)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).first()

    if not match:
        raise HTTPException(
            status_code=404,
            detail="Match not found"
        )

    return match


# Start a match
@router.patch("/{match_id}/start")
def start_match(
    match_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).with_for_update().first()

    if not match:
        raise HTTPException(
            status_code=404,
            detail="Match not found"
        )

    if match.status != "upcoming":
        raise HTTPException(
            status_code=400,
            detail="Only upcoming matches can be started"
        )

    match.status = "live"
    match.current_innings = 1

    innings = Innings(
        match_id=match.id,
        number=1,
        batting_team=match.team1,
        runs=0,
        wickets=0,
        legal_balls=0,
        completed=False
    )

    db.add(innings)
    db.commit()

    return {
        "message": "Match started successfully",
        "match_id": match.id,
        "status": match.status
    }


# Complete a match
@router.patch("/{match_id}/complete")
def complete_match(
    match_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    match = db.query(Match).filter(
        Match.id == match_id
    ).with_for_update().first()

    if not match:
        raise HTTPException(
            status_code=404,
            detail="Match not found"
        )

    if match.status != "live":
        raise HTTPException(
            status_code=400,
            detail="Match is not live"
        )

    match.status = "completed"

    db.query(Innings).filter(
        Innings.match_id == match_id
    ).update({"completed": True})

    db.commit()

    return {
        "message": "Match completed successfully",
        "match_id": match.id,
        "status": match.status
    }