
import { useEffect, useState } from "react";
import {
  Trophy,
  Target,
  TrendingUp,
  RefreshCw,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import API from "./api";

function Predictions({ matchId, score }) {
  const [prediction, setPrediction] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [history, setHistory] = useState([]);
  const [points, setPoints] = useState(0);
  const [over, setOver] = useState("");
  const [bucket, setBucket] = useState("6-10");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loggedIn = Boolean(
    localStorage.getItem("token")
  );

  const currentInnings = score?.scorecard?.at(-1);

  const canPredict =
    score?.status === "live" &&
    currentInnings &&
    !currentInnings.completed;

  const currentOver = currentInnings
    ? Number(currentInnings.overs.split(".")[0])
    : 0;

  const availableOvers = Array.from(
    { length: Math.max(0, 20 - currentOver) },
    (_, i) => currentOver + i + 1
  );

  async function loadData() {
    const requests = [
      API.get(`/predictions/${matchId}`),
      API.get(`/user-predictions/leaderboard/${matchId}`),
    ];

    if (loggedIn) {
      requests.push(
        API.get(`/user-predictions/my/${matchId}`)
      );
    }

    const results = await Promise.allSettled(requests);

    if (results[0].status === "fulfilled") {
      setPrediction(results[0].value.data);
    } else {
      setError("Unable to load match predictions.");
    }

    if (results[1].status === "fulfilled") {
      setLeaderboard(
        results[1].value.data.leaderboard
      );
    }

    if (results[2]?.status === "fulfilled") {
      setHistory(
        results[2].value.data.predictions
      );

      setPoints(
        results[2].value.data.total_points
      );
    } else {
      setHistory([]);
      setPoints(0);
    }
  }

  useEffect(() => {
    loadData();

    const timer = setInterval(loadData, 5000);

    return () => clearInterval(timer);
  }, [matchId, loggedIn]);

  async function submitPrediction(e) {
    e.preventDefault();

    setMessage("");
    setError("");
    setSubmitting(true);

    try {
      const response = await API.post(
        "/user-predictions/",
        {
          match_id: matchId,
          over: Number(over),
          bucket,
        }
      );

      setMessage(response.data.message);
      await loadData();
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        err.response?.status === 401
          ? "Session expired. Please log in again."
          : typeof detail === "string"
          ? detail
          : "Unable to submit prediction."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const chartData = prediction
    ? Object.entries(
        prediction.win_probability || {}
      ).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  const colors = ["#22c55e", "#3b82f6"];

  return (
    <div className="prediction-section">
      <section className="details-panel">
        <div className="section-header">
          <h2>
            <TrendingUp size={23} />
            Match Predictions
          </h2>

          <button
            className="refresh-button"
            onClick={loadData}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {prediction ? (
          <>
            <div className="prediction-grid">
              <div className="prediction-chart">
                <h3>Win Probability</h3>

                <ResponsiveContainer
                  width="100%"
                  height={230}
                >
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {chartData.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={
                            colors[index % colors.length]
                          }
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) =>
                        `${value}%`
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>

                {chartData.map((item, index) => (
                  <div
                    className="probability-row"
                    key={item.name}
                  >
                    <span
                      style={{
                        color:
                          colors[index % colors.length],
                      }}
                    >
                      {item.name}
                    </span>

                    <strong>{item.value}%</strong>
                  </div>
                ))}
              </div>

              <div className="prediction-metrics">
                <div className="stat-card">
                  <Target size={25} />
                  <span>Projected Score</span>
                  <strong>
                    {prediction.projected_score ?? "-"}
                  </strong>
                </div>

                <div className="stat-card">
                  <TrendingUp size={25} />
                  <span>Current Run Rate</span>
                  <strong>
                    {prediction.current_run_rate}
                  </strong>
                </div>
              </div>
            </div>

            <div className="analysis-box">
              <h3>Match Analysis</h3>
              <p>{prediction.analysis}</p>

              <small>
                Statistical estimates, not guaranteed
                match outcomes.
              </small>
            </div>
          </>
        ) : (
          <p>Loading predictions...</p>
        )}
      </section>

      <section className="details-panel">
        <h2>
          <Target size={23} />
          Predict Over Runs
        </h2>

        {!loggedIn ? (
          <p>
            Please log in to submit your predictions.
          </p>
        ) : !canPredict ? (
          <p>
            Predictions are unavailable for this
            match right now.
          </p>
        ) : (
          <form
            className="prediction-form"
            onSubmit={submitPrediction}
          >
            <p className="muted">
              Predict an over before it starts.
              Earn 10 virtual points for a correct
              prediction.
            </p>

            <label>
              Select Over

              <select
                value={over}
                onChange={(e) =>
                  setOver(e.target.value)
                }
                required
              >
                <option value="">
                  Choose an over
                </option>

                {availableOvers.map((number) => (
                  <option
                    key={number}
                    value={number}
                  >
                    Over {number}
                  </option>
                ))}
              </select>
            </label>

            <label>Expected Runs</label>

            <div className="bucket-grid">
              {["0-5", "6-10", "11-15", "16+"].map(
                (item) => (
                  <button
                    type="button"
                    key={item}
                    className={
                      bucket === item
                        ? "bucket-button selected"
                        : "bucket-button"
                    }
                    onClick={() => setBucket(item)}
                  >
                    {item}
                  </button>
                )
              )}
            </div>

            <button
              className="primary-button"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Submitting..."
                : "Submit Prediction"}
            </button>
          </form>
        )}

        {message && (
          <p className="success-message">
            {message}
          </p>
        )}

        {error && (
          <p className="error-message">{error}</p>
        )}
      </section>

      {loggedIn && (
        <section className="details-panel">
          <div className="section-header">
            <h2>My Predictions</h2>

            <div className="points-label">
              <Trophy size={20} />
              {points} Points
            </div>
          </div>

          {history.length === 0 ? (
            <p>No predictions available.</p>
          ) : (
            <div className="table-wrapper">
              <table className="prediction-table">
                <thead>
                  <tr>
                    <th>Innings</th>
                    <th>Over</th>
                    <th>Prediction</th>
                    <th>Status</th>
                    <th>Points</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td>{item.innings}</td>
                      <td>{item.over}</td>
                      <td>{item.bucket}</td>

                      <td>
                        <span
                          className={
                            !item.settled
                              ? "pending-text"
                              : item.points > 0
                              ? "correct-text"
                              : "muted"
                          }
                        >
                          {!item.settled
                            ? "Pending"
                            : item.points > 0
                            ? "Correct"
                            : "No points"}
                        </span>
                      </td>

                      <td>{item.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="details-panel">
        <h2>
          <Trophy size={23} />
          Match Leaderboard
        </h2>

        {leaderboard.length === 0 ? (
          <p>No leaderboard entries yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="prediction-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Predictions</th>
                  <th>Points</th>
                </tr>
              </thead>

              <tbody>
                {leaderboard.map((item) => (
                  <tr key={item.user_id}>
                    <td>
                      {item.rank === 1
                        ? "🥇"
                        : item.rank === 2
                        ? "🥈"
                        : item.rank === 3
                        ? "🥉"
                        : item.rank}
                    </td>

                    <td>{item.name}</td>
                    <td>{item.total_predictions}</td>

                    <td className="correct-text">
                      {item.total_points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Predictions;
