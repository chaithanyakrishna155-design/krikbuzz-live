
import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Activity,
  Radio,
  RefreshCw,
  Target,
  Clock,
  Trophy,
  Bot,
} from "lucide-react";

import API from "./api";
import Predictions from "./Predictions";
import Chatbot from "./Chatbot";

function MatchDetails({
  matchId,
  onBack,
  user,
  onLogin,
}) {
  const [score, setScore] = useState(null);
  const [balls, setBalls] = useState([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState(
    sessionStorage.getItem("matchTab") || "score"
  );

  async function loadData() {
    try {
      const [scoreResponse, ballResponse] =
        await Promise.all([
          API.get(`/scoring/${matchId}/scorecard`),
          API.get(`/scoring/${matchId}/balls`),
        ]);

      setScore(scoreResponse.data);
      setBalls(ballResponse.data);
      setError("");
    } catch {
      setError("Unable to load match details.");
    }
  }

  useEffect(() => {
    let active = true;

    loadData();

    const socket = new WebSocket(
      `ws://127.0.0.1:8000/ws/matches/${matchId}`
    );

    socket.onopen = () => {
      if (active) setConnected(true);
    };

    socket.onmessage = async (event) => {
      if (!active) return;

      try {
        const data = JSON.parse(event.data);

        if (data.error) {
          setError(data.error);
          return;
        }

        setScore(data);

        const response = await API.get(
          `/scoring/${matchId}/balls`
        );

        if (active) {
          setBalls(response.data);
          setError("");
        }
      } catch {
        if (active) {
          setError("Unable to update live match data.");
        }
      }
    };

    socket.onclose = () => {
      if (active) setConnected(false);
    };

    socket.onerror = () => {
      if (active) setConnected(false);
    };

    const timer = setInterval(loadData, 5000);

    return () => {
      active = false;
      clearInterval(timer);
      socket.close();
    };
  }, [matchId]);

  function ballLabel(ball) {
    if (ball.is_wicket) return "W";
    if (ball.extra_type === "wide") return "WD";
    if (ball.extra_type === "no_ball") return "NB";

    return (ball.runs || 0) + (ball.extras || 0);
  }

  function ballClass(ball) {
    return `ball-circle ${
      ball.is_wicket
        ? "wicket"
        : ball.runs === 4 || ball.runs === 6
        ? "boundary"
        : ""
    }`;
  }

  return (
    <main className="container match-details">

      {/* BACK AND REFRESH BUTTONS */}

      <div className="details-navigation">
        <button
          className="back-button"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Back to Matches
        </button>

        <button
          className="refresh-button"
          onClick={loadData}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <p className="error-message">{error}</p>
      )}

      {!score && !error && <p>Loading match...</p>}

      {score && (
        <>
          {/* MATCH SCORE BANNER */}

          <section className="score-banner">
            <div className="match-header">
              <span className={`status ${score.status}`}>
                {score.status.toUpperCase()}
              </span>

              <span className="connection-status">
                <Radio size={15} />

                {score.status === "completed"
                  ? "Match ended"
                  : connected
                  ? "Live connected"
                  : "Auto refresh"}
              </span>
            </div>

            <h1>
              {score.team1} vs {score.team2}
            </h1>

            <p className="muted">T20 Cricket Match</p>

            <div className="innings-grid">
              {score.scorecard.map((innings) => (
                <div
                  className="innings-card"
                  key={innings.innings}
                >
                  <span className="muted">
                    Innings {innings.innings}
                  </span>

                  <h3>{innings.batting_team}</h3>

                  <div className="big-score">
                    {innings.runs}/{innings.wickets}
                  </div>

                  <p>{innings.overs} overs</p>

                  <div className="run-rate">
                    Run Rate: {innings.run_rate}
                  </div>

                  {innings.completed && (
                    <small>Innings completed</small>
                  )}
                </div>
              ))}

              {score.scorecard.length === 0 && (
                <p>Match has not started.</p>
              )}
            </div>

            {score.result && (
              <div className="result-banner">
                {score.result}
              </div>
            )}
          </section>

          {/* MATCH NAVIGATION TABS */}

          <div className="match-tabs">

            <button
              className={
                activeTab === "score" ? "active" : ""
              }
              onClick={() => setActiveTab("score")}
            >
              <Activity size={18} />
              Live Score
            </button>

            <button
              className={
                activeTab === "predictions"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("predictions")
              }
            >
              <Trophy size={18} />
              Predictions & Leaderboard
            </button>

            <button
              className={
                activeTab === "chatbot"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("chatbot")
              }
            >
              <Bot size={18} />
              AI Assistant
            </button>

          </div>

          {/* LIVE SCORE TAB */}

          {activeTab === "score" && (
            <>
              {score.target !== null && (
                <section className="chase-grid">

                  <div className="stat-card">
                    <Target size={24} />
                    <span>Target</span>
                    <strong>{score.target}</strong>
                  </div>

                  <div className="stat-card">
                    <Activity size={24} />
                    <span>Runs Required</span>
                    <strong>
                      {score.runs_required}
                    </strong>
                  </div>

                  <div className="stat-card">
                    <Clock size={24} />
                    <span>Balls Remaining</span>
                    <strong>
                      {score.balls_remaining}
                    </strong>
                  </div>

                  <div className="stat-card">
                    <Activity size={24} />
                    <span>Required Run Rate</span>
                    <strong>
                      {score.required_run_rate ?? "-"}
                    </strong>
                  </div>

                </section>
              )}

              {/* RECENT DELIVERIES */}

              <section className="details-panel">
                <h2>Recent Deliveries</h2>

                <div className="recent-balls">
                  {balls.slice(-6).map((ball) => (
                    <div
                      key={ball.id}
                      className={ballClass(ball)}
                    >
                      {ballLabel(ball)}
                    </div>
                  ))}

                  {balls.length === 0 && (
                    <p>No deliveries recorded yet.</p>
                  )}
                </div>
              </section>

              {/* BALL-BY-BALL COMMENTARY */}

              <section className="details-panel">
                <h2>Ball-by-Ball Commentary</h2>

                {balls.length === 0 && (
                  <p>No commentary available.</p>
                )}

                {[...balls].reverse().map((ball) => (
                  <div
                    className="commentary-row"
                    key={ball.id}
                  >
                    <div className="over-number">
                      {ball.over}.{ball.ball_number}

                      <small>
                        Innings {ball.innings}
                      </small>
                    </div>

                    <div className={ballClass(ball)}>
                      {ballLabel(ball)}
                    </div>

                    <div className="commentary-text">
                      <strong>
                        {ball.bowler} to {ball.batsman}
                      </strong>

                      <p>
                        {ball.commentary ||
                          `${(ball.runs || 0) +
                            (ball.extras || 0)} runs`}
                      </p>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {/* PREDICTIONS AND LEADERBOARD TAB */}

          {activeTab === "predictions" && (
            <Predictions
              matchId={matchId}
              score={score}
            />
          )}

          {/* GEMINI AI CHATBOT TAB */}

          {activeTab === "chatbot" && (
            <Chatbot
              key={`${matchId}-${user?.id ?? "guest"}`}
              matchId={matchId}
              user={user}
              onLogin={onLogin}
            />
          )}

        </>
      )}
    </main>
  );
}

export default MatchDetails;
