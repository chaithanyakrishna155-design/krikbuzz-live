from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Table,
    func
)

from database import Base, engine


# 1. User Model
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)
    created_at = Column(DateTime, server_default=func.now())


# 2. Match Model
class Match(Base):
    __table__ = Table(
        "matches",
        Base.metadata,
        autoload_with=engine
    )


# 3. Innings Model
class Innings(Base):
    __table__ = Table(
        "innings",
        Base.metadata,
        autoload_with=engine
    )


# 4. Ball Model
class Ball(Base):
    __table__ = Table(
        "balls",
        Base.metadata,
        autoload_with=engine
    )


# 5. Prediction Model
class Prediction(Base):
    __table__ = Table(
        "predictions",
        Base.metadata,
        autoload_with=engine
    )


# 6. Chat Message Model
class ChatMessage(Base):
    __table__ = Table(
        "chat_messages",
        Base.metadata,
        autoload_with=engine
    )