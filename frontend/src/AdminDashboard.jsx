
import { useEffect, useState } from "react";

import {
  ShieldCheck,
  Plus,
  Activity,
  Trophy,
  Play,
  RefreshCw,
  ArrowLeft,
  Target,
} from "lucide-react";

import API from "./api";
import "./AdminDashboard.css";

function AdminDashboard({ user, onBack }) {
  const [matches, setMatches] = useState([]);
  const [matchId, setMatchId] = useState("");
  const [score, setScore] = useState(null);

  const [team1, setTeam1] = useState("");
  const [team2, setTeam2] = useState("");

  const [batsman, setBatsman] = useState("");
  const [bowler, setBowler] = useState("");
  const [runs, setRuns] = useState(0);
  const [extras, setExtras] = useState(0);
  const [extraType, setExtraType] = useState("");
  const [wicket, setWicket] = useState(false);
  const [commentary, setCommentary] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selectedMatch = matches.find(
    (match) => match.id === matchId
  );

  const currentInnings = score?.scorecard?.at(-1);

  const liveCount = matches.filter(
    (match) => match.status === "live"
  ).length;

  const completedCount = matches.filter(
    (match) => match.status === "completed"
  ).length;

  function showError(err) {
    const detail = err.response?.data?.detail;

    setError(
      err.response?.status === 401
        ? "Session expired. Please log in again."
        : err.response?.status === 403
        ? "Administrator access required."
        : typeof detail === "string"
        ? detail
        : "Request failed. Check your inputs and backend."
    );
  }

  async function loadMatches() {
    try {
      const response = await API.get("/matches/");
      setMatches(response.data);
    } catch (err) {
      showError(err);
    }
  }

  async function loadScore(id) {
    if (!id) return;

    try {
      const response = await API.get(
        `/scoring/${id}/scorecard`
      );

      setScore(response.data);
    } catch (err) {
      showError(err);
    }
  }

  useEffect(() => {
    if (user?.role === "admin") {
      loadMatches();
    }
  }, [user]);

  useEffect(() => {
    setScore(null);
    setMessage("");
    setError("");

    if (matchId && user?.role === "admin") {
      loadScore(matchId);
    }
  }, [matchId, user]);

  async function refreshData() {
    await loadMatches();

    if (matchId) {
      await loadScore(matchId);
    }
  }

  async function createMatch(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (
      team1.trim().toLowerCase() ===
      team2.trim().toLowerCase()
    ) {
      setError("Please enter two different teams.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.post("/matches/", {
        team1: team1.trim(),
        team2: team2.trim(),
      });

      setMessage("Match created successfully!");

      setTeam1("");
      setTeam2("");

      await loadMatches();

      if (response.data.id) {
        setMatchId(response.data.id);
      }
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  async function performAction(url, successMessage) {
    if (!matchId || loading) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await API.patch(url);

      setMessage(successMessage);

      await refreshData();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  function startMatch() {
    performAction(
      `/matches/${matchId}/start`,
      "Match started successfully!"
    );
  }

  function startSecondInnings() {
    if (
      !window.confirm(
        "End the first innings and start the second innings?"
      )
    ) {
      return;
    }

    performAction(
      `/scoring/${matchId}/second-innings`,
      "Second innings started successfully!"
    );
  }

  function completeMatch() {
    if (
      !window.confirm(
        "Are you sure you want to complete this match?"
      )
    ) {
      return;
    }

    performAction(
      `/matches/${matchId}/complete`,
      "Match completed successfully!"
    );
  }

  function changeExtraType(type) {
    setExtraType(type);
    setExtras(type ? 1 : 0);

    if (
      ["wide", "bye", "leg_bye"].includes(type)
    ) {
      setRuns(0);
    }

    if (type === "wide" || type === "no_ball") {
      setWicket(false);
    }
  }

  async function submitBall(e) {
    e.preventDefault();

    if (!matchId || loading) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await API.post(
        `/scoring/${matchId}/ball`,
        {
          batsman: batsman.trim(),
          bowler: bowler.trim(),
          runs: Number(runs),
          extras: Number(extras),
          extra_type: extraType || null,
          is_wicket: wicket,
          commentary: commentary.trim(),
        }
      );

      setMessage(
        `Delivery recorded! Score: ${
          response.data.runs
        }/${response.data.wickets} (${
          response.data.overs
        } overs)`
      );

      setRuns(0);
      setExtras(0);
      setExtraType("");
      setWicket(false);
      setCommentary("");

      await refreshData();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  if (user?.role !== "admin") {
    return (
      <main className="container">
        <section className="details-panel">
          <h2>Access Denied</h2>

          <p>
            Only administrators can access this dashboard.
          </p>

          <button
            className="back-button"
            onClick={onBack}
          >
            Back to Home
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="container admin-dashboard">

      <div className="details-navigation">
        <button
          className="back-button"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Back to Home
        </button>

        <button
          className="refresh-button"
          onClick={refreshData}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <section className="admin-header">
        <ShieldCheck size={42} />

        <div>
          <h1>Admin Dashboard</h1>
          <p>
            Manage cricket matches and live scoring.
          </p>
        </div>
      </section>

      <section className="admin-stats">
        <div className="stat-card">
          <Activity size={25} />
          <span>Total Matches</span>
          <strong>{matches.length}</strong>
        </div>

        <div className="stat-card">
          <Play size={25} />
          <span>Live Matches</span>
          <strong>{liveCount}</strong>
        </div>

        <div className="stat-card">
          <Trophy size={25} />
          <span>Completed Matches</span>
          <strong>{completedCount}</strong>
        </div>
      </section>

      {message && (
        <p className="success-message" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {/* CREATE MATCH */}

      <section className="details-panel">
        <h2>
          <Plus size={23} />
          Create New Match
        </h2>

        <form
          className="admin-form"
          onSubmit={createMatch}
        >
          <div className="admin-form-grid">
            <label>
              Team 1

              <input
                type="text"
                placeholder="Enter first team"
                value={team1}
                onChange={(e) =>
                  setTeam1(e.target.value)
                }
                maxLength={100}
                required
              />
            </label>

            <label>
              Team 2

              <input
                type="text"
                placeholder="Enter second team"
                value={team2}
                onChange={(e) =>
                  setTeam2(e.target.value)
                }
                maxLength={100}
                required
              />
            </label>
          </div>

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            <Plus size={18} />
            Create Match
          </button>
        </form>
      </section>

      {/* SELECT MATCH */}

      <section className="details-panel">
        <h2>
          <Activity size={23} />
          Manage Matches
        </h2>

        <div className="admin-form">
          <label>
            Select Match

            <select
              value={matchId}
              disabled={loading}
              onChange={(e) =>
                setMatchId(e.target.value)
              }
            >
              <option value="">
                Choose a match
              </option>

              {matches.map((match) => (
                <option
                  key={match.id}
                  value={match.id}
                >
                  {match.team1} vs {match.team2}
                  {" - "}
                  {match.status.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedMatch && (
          <div className="admin-match-info">
            <div className="match-header">
              <h3>
                {selectedMatch.team1} vs{" "}
                {selectedMatch.team2}
              </h3>

              <span
                className={`status ${selectedMatch.status}`}
              >
                {selectedMatch.status.toUpperCase()}
              </span>
            </div>

            {score?.scorecard.map((innings) => (
              <div
                className="admin-score-row"
                key={innings.innings}
              >
                <span>{innings.batting_team}</span>

                <strong>
                  {innings.runs}/{innings.wickets}
                  {" ("}
                  {innings.overs}
                  {" overs)"}
                </strong>
              </div>
            ))}

            {score?.result && (
              <div className="result-banner">
                {score.result}
              </div>
            )}

            {selectedMatch.status === "upcoming" && (
              <button
                className="primary-button"
                onClick={startMatch}
                disabled={loading}
              >
                <Play size={18} />
                Start Match
              </button>
            )}

            {selectedMatch.status === "completed" && (
              <p className="muted">
                This match has been completed.
              </p>
            )}
          </div>
        )}
      </section>

      {/* LIVE SCORING */}

      {selectedMatch?.status === "live" &&
        score?.match_id === matchId && (
          <section className="details-panel">

            <h2>
              <Target size={23} />
              Live Scoring Controls
            </h2>

            {currentInnings && (
              <div className="admin-current-score">
                <span>
                  {currentInnings.batting_team}
                  {" - Innings "}
                  {currentInnings.innings}
                </span>

                <strong>
                  {currentInnings.runs}/
                  {currentInnings.wickets}
                </strong>

                <p>
                  {currentInnings.overs} overs
                </p>
              </div>
            )}

            {currentInnings &&
              !currentInnings.completed && (
                <form
                  className="admin-form"
                  onSubmit={submitBall}
                >
                  <div className="admin-form-grid">
                    <label>
                      Batsman

                      <input
                        type="text"
                        placeholder="Batsman name"
                        value={batsman}
                        onChange={(e) =>
                          setBatsman(e.target.value)
                        }
                        maxLength={100}
                        required
                      />
                    </label>

                    <label>
                      Bowler

                      <input
                        type="text"
                        placeholder="Bowler name"
                        value={bowler}
                        onChange={(e) =>
                          setBowler(e.target.value)
                        }
                        maxLength={100}
                        required
                      />
                    </label>
                  </div>

                  <label>Runs Scored</label>

                  <div className="admin-run-buttons">
                    {[0, 1, 2, 3, 4, 5, 6].map(
                      (number) => (
                        <button
                          key={number}
                          type="button"
                          className={
                            runs === number
                              ? "run-button selected"
                              : "run-button"
                          }
                          disabled={
                            loading ||
                            (
                              number !== 0 &&
                              ["wide", "bye", "leg_bye"]
                                .includes(extraType)
                            )
                          }
                          onClick={() =>
                            setRuns(number)
                          }
                        >
                          {number}
                        </button>
                      )
                    )}
                  </div>

                  <div className="admin-form-grid">
                    <label>
                      Extra Type

                      <select
                        value={extraType}
                        onChange={(e) =>
                          changeExtraType(e.target.value)
                        }
                      >
                        <option value="">
                          No Extras
                        </option>

                        <option value="wide">
                          Wide
                        </option>

                        <option value="no_ball">
                          No Ball
                        </option>

                        <option value="bye">
                          Bye
                        </option>

                        <option value="leg_bye">
                          Leg Bye
                        </option>
                      </select>
                    </label>

                    <label>
                      Extra Runs

                      <input
                        type="number"
                        min={extraType ? 1 : 0}
                        max={extraType ? 10 : 0}
                        value={extras}
                        disabled={!extraType}
                        onChange={(e) =>
                          setExtras(
                            Number(e.target.value)
                          )
                        }
                        required
                      />
                    </label>
                  </div>

                  <label className="admin-wicket">
                    <input
                      type="checkbox"
                      checked={wicket}
                      disabled={
                        extraType === "wide" ||
                        extraType === "no_ball"
                      }
                      onChange={(e) =>
                        setWicket(e.target.checked)
                      }
                    />

                    Wicket Taken
                  </label>

                  <label>
                    Ball Commentary

                    <textarea
                      rows={3}
                      placeholder="Describe the delivery..."
                      value={commentary}
                      onChange={(e) =>
                        setCommentary(e.target.value)
                      }
                    />
                  </label>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={loading}
                  >
                    {loading
                      ? "Processing..."
                      : "Submit Delivery"}
                  </button>
                </form>
              )}

            {currentInnings?.completed && (
              <p className="muted">
                Current innings has ended.
              </p>
            )}

            <div className="admin-action-buttons">
              {currentInnings?.innings === 1 && (
                <button
                  className="second-innings-button"
                  onClick={startSecondInnings}
                  disabled={loading}
                >
                  Start Second Innings
                </button>
              )}

              <button
                className="complete-match-button"
                onClick={completeMatch}
                disabled={loading}
              >
                Complete Match
              </button>
            </div>
          </section>
        )}

    </main>
  );
}

export default AdminDashboard;
