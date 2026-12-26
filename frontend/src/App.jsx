
import { useEffect, useState } from "react";

import {
  Activity,
  Trophy,
  Bot,
  RefreshCw,
  ArrowRight,
  Radio,
  LogIn,
  LogOut,
  UserCircle,
  ShieldCheck,
} from "lucide-react";

import API from "./api";
import Auth from "./Auth";
import MatchDetails from "./MatchDetails";
import AdminDashboard from "./AdminDashboard";
import "./App.css";

function App() {
  const [matches, setMatches] = useState([]);
  const [scores, setScores] = useState({});
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);

  // LOAD LOGGED-IN USER

  async function loadUser() {
    if (!localStorage.getItem("token")) return;

    try {
      const response = await API.get("/auth/me");
      setUser(response.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setUser(null);
        setShowAdmin(false);
      }
    }
  }

  // LOGOUT

  function logout() {
    localStorage.removeItem("token");
    setUser(null);
    setShowAdmin(false);
    setSelectedMatch(null);
    window.scrollTo(0, 0);
  }

  // LOAD MATCHES AND SCORES

  async function loadMatches() {
    try {
      const response = await API.get("/matches/");
      const matchList = response.data;

      setMatches(matchList);

      const results = await Promise.allSettled(
        matchList.map(async (match) => {
          const response = await API.get(
            `/scoring/${match.id}/scorecard`
          );

          return [match.id, response.data];
        })
      );

      const scoreData = {};

      results.forEach((result) => {
        if (result.status === "fulfilled") {
          const [id, data] = result.value;
          scoreData[id] = data;
        }
      });

      setScores(scoreData);
      setError("");
    } catch {
      setError("Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (selectedMatch || showAdmin) return;

    loadMatches();

    const timer = setInterval(loadMatches, 5000);

    return () => clearInterval(timer);
  }, [selectedMatch, showAdmin]);

  // OPEN ADMIN DASHBOARD

  function openAdmin() {
    if (user?.role !== "admin") return;

    setSelectedMatch(null);
    setShowAdmin(true);
    window.scrollTo(0, 0);
  }

  // OPEN MATCH WITH SELECTED TAB

  function openMatch(matchId, tab = "score") {
    sessionStorage.setItem("matchTab", tab);

    setShowAdmin(false);
    setSelectedMatch(matchId);

    window.scrollTo(0, 0);
  }

  // OPEN PREDICTIONS OR AI ASSISTANT

  function openFeature(tab) {
    const match =
      matches.find((item) => item.status === "live") ||
      matches[0];

    if (match) {
      openMatch(match.id, tab);
    } else {
      goToMatches();
    }
  }

  // HOMEPAGE NAVIGATION

  function goHome() {
    setShowAdmin(false);
    setSelectedMatch(null);

    window.scrollTo(0, 0);
  }

  function goToMatches() {
    setShowAdmin(false);
    setSelectedMatch(null);
    setFilter("all");

    setTimeout(() => {
      document
        .getElementById("matches")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }

  // MATCH FILTERS

  const filteredMatches = matches.filter(
    (match) =>
      filter === "all" || match.status === filter
  );

  const liveCount = matches.filter(
    (match) => match.status === "live"
  ).length;

  // DISPLAY TEAM SCORE

  function teamScore(matchId, team) {
    if (!scores[matchId]) return "Unavailable";

    const score = scores[matchId].scorecard?.find(
      (item) => item.batting_team === team
    );

    return score
      ? `${score.runs}/${score.wickets} (${score.overs})`
      : "Yet to bat";
  }

  return (
    <div className="app">

      {/* NAVIGATION BAR */}

      <header className="navbar">
        <a
          className="brand"
          href="/"
          onClick={(e) => {
            e.preventDefault();
            goHome();
          }}
        >
          <Activity size={30} />
          <span>Krikbuzz Live</span>
        </a>

        <nav className="nav-links">

          <button onClick={goHome}>
            Home
          </button>

          <button onClick={goToMatches}>
            Matches
          </button>

          {/* ADMIN-ONLY NAVIGATION */}

          {user?.role === "admin" && (
            <button
              className="admin-nav-button"
              onClick={openAdmin}
            >
              <ShieldCheck size={18} />
              Admin Dashboard
            </button>
          )}

        </nav>

        {/* USER AUTHENTICATION */}

        <div className="user-actions">
          {user ? (
            <>
              <div className="user-profile">
                <UserCircle size={25} />

                <div>
                  <strong>{user.name}</strong>

                  <small>
                    {user.role === "admin"
                      ? "Administrator"
                      : "Cricket Fan"}
                  </small>
                </div>

                {user.role === "admin" && (
                  <ShieldCheck size={19} />
                )}
              </div>

              <button
                className="logout-button"
                onClick={logout}
              >
                <LogOut size={17} />
                Logout
              </button>
            </>
          ) : (
            <button
              className="login-button"
              onClick={() => setShowAuth(true)}
            >
              <LogIn size={18} />
              Login / Register
            </button>
          )}
        </div>
      </header>

      {/* ADMIN DASHBOARD */}

      {showAdmin && user?.role === "admin" ? (
        <AdminDashboard
          user={user}
          onBack={goHome}
        />

      ) : selectedMatch ? (

        /* MATCH DETAILS PAGE */

        <MatchDetails
          key={selectedMatch}
          matchId={selectedMatch}
          onBack={goToMatches}
          user={user}
          onLogin={() => setShowAuth(true)}
        />

      ) : (

        /* HOMEPAGE */

        <main className="container">

          {/* HERO SECTION */}

          <section className="hero">
            <div className="hero-label">
              <Radio size={16} />
              LIVE CRICKET EXPERIENCE
            </div>

            <h1>Every Ball. Every Moment.</h1>

            <p>
              Live scores, intelligent predictions and
              your personal AI cricket assistant.
            </p>

            {user && (
              <p className="welcome-user">
                Welcome, {user.name}!
              </p>
            )}

            <div className="hero-stats">
              <div>
                <strong>{matches.length}</strong>
                <span>Total Matches</span>
              </div>

              <div>
                <strong>{liveCount}</strong>
                <span>Live Matches</span>
              </div>

              <div>
                <strong>AI</strong>
                <span>Powered Insights</span>
              </div>
            </div>
          </section>

          {/* CRICKET MATCHES */}

          <section
            id="matches"
            className="matches-section"
          >
            <div className="section-header">
              <h2>Cricket Matches</h2>

              <button
                className="refresh-button"
                onClick={loadMatches}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {/* MATCH STATUS FILTERS */}

            <div className="filters">
              {["all", "live", "upcoming", "completed"].map(
                (item) => (
                  <button
                    key={item}
                    className={
                      filter === item ? "active" : ""
                    }
                    onClick={() => setFilter(item)}
                  >
                    {item.toUpperCase()}
                  </button>
                )
              )}
            </div>

            {loading && (
              <p>Loading matches...</p>
            )}

            {error && (
              <p className="error-message">
                {error}
              </p>
            )}

            {!loading &&
              !error &&
              filteredMatches.length === 0 && (
                <p>No matches available.</p>
              )}

            {/* MATCH CARDS */}

            <div className="match-grid">
              {filteredMatches.map((match) => (
                <article
                  className="match-card clickable-card"
                  key={match.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openMatch(match.id)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" ||
                      e.key === " "
                    ) {
                      e.preventDefault();
                      openMatch(match.id);
                    }
                  }}
                >
                  <div className="match-header">
                    <span
                      className={`status ${match.status}`}
                    >
                      {match.status.toUpperCase()}
                    </span>

                    <span className="muted">
                      T20 Match
                    </span>
                  </div>

                  <div className="team-row">
                    <span>{match.team1}</span>

                    <strong>
                      {teamScore(match.id, match.team1)}
                    </strong>
                  </div>

                  <div className="team-row">
                    <span>{match.team2}</span>

                    <strong>
                      {teamScore(match.id, match.team2)}
                    </strong>
                  </div>

                  <div className="match-result">
                    {scores[match.id]?.result ||
                      (match.status === "live"
                        ? "Match in progress"
                        : match.status === "upcoming"
                        ? "Match yet to start"
                        : "Match completed")}
                  </div>

                  <div className="card-footer">
                    <Activity size={17} />
                    Live Score Centre
                    <ArrowRight size={17} />
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* FUNCTIONAL FEATURE CARDS */}

          <section className="features">

            {/* LIVE SCORES */}

            <button
              className="feature-card clickable-card"
              onClick={goToMatches}
              style={{
                textAlign: "left",
                color: "inherit",
              }}
            >
              <Activity size={30} />

              <h3>Live Scores</h3>

              <p>
                Follow the latest match scores.
              </p>
            </button>

            {/* PREDICTIONS */}

            <button
              className="feature-card clickable-card"
              onClick={() =>
                openFeature("predictions")
              }
              style={{
                textAlign: "left",
                color: "inherit",
              }}
            >
              <Trophy size={30} />

              <h3>Predictions</h3>

              <p>
                Predict over totals and earn points.
              </p>
            </button>

            {/* GEMINI AI ASSISTANT */}

            <button
              className="feature-card clickable-card"
              onClick={() =>
                openFeature("chatbot")
              }
              style={{
                textAlign: "left",
                color: "inherit",
              }}
            >
              <Bot size={30} />

              <h3>AI Assistant</h3>

              <p>
                Intelligent cricket match analysis.
              </p>
            </button>

          </section>
        </main>
      )}

      {/* FOOTER */}

      <footer>
        Krikbuzz Live | AI-Powered Cricket Match Centre
      </footer>

      {/* LOGIN AND REGISTRATION POPUP */}

      {showAuth && (
        <Auth
          onClose={() => setShowAuth(false)}
          onLogin={setUser}
        />
      )}

    </div>
  );
}

export default App;
