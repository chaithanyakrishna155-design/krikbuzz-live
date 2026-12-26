
import { useState } from "react";
import { LogIn, UserPlus, X } from "lucide-react";
import API from "./api";

function Auth({ onClose, onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "register") {
        await API.post("/auth/register", {
          name,
          email,
          password,
        });
      }

      const response = await API.post("/auth/login", {
        email,
        password,
      });

      localStorage.setItem(
        "token",
        response.data.access_token
      );

      const userResponse = await API.get("/auth/me");

      onLogin(userResponse.data);
      onClose();
    } catch (err) {
      localStorage.removeItem("token");

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Authentication failed. Check your details."
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode() {
    setMode(mode === "login" ? "register" : "login");
    setError("");
  }

  return (
    <div className="auth-overlay">
      <div className="auth-card">
        <button
          className="close-button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close"
        >
          <X size={22} />
        </button>

        <div className="auth-icon">
          {mode === "login" ? (
            <LogIn size={32} />
          ) : (
            <UserPlus size={32} />
          )}
        </div>

        <h2>
          {mode === "login"
            ? "Welcome Back"
            : "Create Account"}
        </h2>

        <p className="auth-subtitle">
          Join the Krikbuzz Live experience
        </p>

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <label>
              Full Name
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
          )}

          <label>
            Email Address
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && (
            <p className="error-message">{error}</p>
          )}

          <button
            className="primary-button"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Login"
              : "Register"}
          </button>
        </form>

        <div className="auth-switch">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}

          <button onClick={changeMode} disabled={loading}>
            {mode === "login" ? "Register" : "Login"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Auth;
