
import { useEffect, useState, useRef } from "react";

import {
  Bot,
  Send,
  UserCircle,
  Sparkles,
  MessageCircle,
} from "lucide-react";

import API from "./api";
import "./Chatbot.css";

function Chatbot({ matchId, user, onLogin }) {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] =
    useState(true);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);

  const suggestions = [
    "Who is likely to win this match?",
    "What is the current match situation?",
    "What is the projected score?",
    "Summarize the recent deliveries.",
    "Explain the current run rate.",
    "Which team has the advantage?",
  ];

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setHistoryLoading(true);
      setMessages([]);
      setError("");

      if (!user) {
        setHistoryLoading(false);
        return;
      }

      try {
        const response = await API.get(
          `/chatbot/history/${matchId}`
        );

        const previousMessages = [];

        response.data.history.forEach((item) => {
          if (item.content.question) {
            previousMessages.push({
              role: "user",
              text: item.content.question,
            });
          }

          if (item.content.answer) {
            previousMessages.push({
              role: "assistant",
              text: item.content.answer,
            });
          }
        });

        if (active) {
          setMessages(previousMessages);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.status === 401
              ? "Session expired. Please log in again."
              : "Unable to load chat history."
          );
        }
      } finally {
        if (active) setHistoryLoading(false);
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [matchId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages, loading]);

  async function sendQuestion(text) {
    const cleanQuestion = text.trim();

    if (!cleanQuestion || loading || !user) return;

    setError("");
    setQuestion("");
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: cleanQuestion,
      },
    ]);

    try {
      const response = await API.post(
        "/chatbot/ask",
        {
          match_id: matchId,
          question: cleanQuestion,
        },
        {
          timeout: 90000,
        }
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: response.data.answer,
        },
      ]);
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        err.response?.status === 401
          ? "Session expired. Please log in again."
          : err.response?.status === 429
          ? "AI quota exceeded. Try again later."
          : typeof detail === "string"
          ? detail
          : "Unable to get an AI response. Try again."
      );

      setQuestion(cleanQuestion);

      setMessages((previous) =>
        previous.slice(0, -1)
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuestion(question);
  }

  return (
    <section className="details-panel chatbot-panel">
      <div className="chatbot-header">
        <div className="chatbot-logo">
          <Bot size={30} />
        </div>

        <div>
          <h2>Krikbuzz AI Assistant</h2>
          <p>Powered by Google Gemini</p>
        </div>

        <div className="ai-label">
          <Sparkles size={15} />
          AI
        </div>
      </div>

      {!user ? (
        <div className="chat-login">
          <Bot size={55} />

          <h3>Your Personal Cricket Assistant</h3>

          <p>
            Log in to ask questions about this match
            and receive AI-powered analysis.
          </p>

          <button
            className="primary-button"
            onClick={onLogin}
          >
            Login to Chat
          </button>
        </div>
      ) : (
        <>
          <div className="chat-window">
            <div className="chat-message assistant">
              <div className="chat-avatar">
                <Bot size={20} />
              </div>

              <div className="chat-bubble">
                <strong>Krikbuzz AI</strong>

                <p>
                  Hello! I am your AI cricket assistant.
                  Ask me about live scores, match
                  predictions, run rates or recent
                  deliveries.
                </p>
              </div>
            </div>

            {historyLoading && (
              <p className="muted">
                Loading chat history...
              </p>
            )}

            {messages.map((message, index) => (
              <div
                className={`chat-message ${message.role}`}
                key={index}
              >
                <div className="chat-avatar">
                  {message.role === "user" ? (
                    <UserCircle size={20} />
                  ) : (
                    <Bot size={20} />
                  )}
                </div>

                <div className="chat-bubble">
                  <strong>
                    {message.role === "user"
                      ? "You"
                      : "Krikbuzz AI"}
                  </strong>

                  <p>{message.text}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-message assistant">
                <div className="chat-avatar">
                  <Bot size={20} />
                </div>

                <div className="chat-bubble">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>

                  <small>Analyzing the match...</small>
                </div>
              </div>
            )}

            <div ref={bottomRef}></div>
          </div>

          <div className="suggested-questions">
            <h4>
              <MessageCircle size={17} />
              Suggested Questions
            </h4>

            <div className="suggestion-grid">
              {suggestions.map((item) => (
                <button
                  key={item}
                  disabled={loading || historyLoading}
                  onClick={() => sendQuestion(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="error-message">{error}</p>
          )}

          <form
            className="chat-input-form"
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              placeholder="Ask anything about this match..."
              value={question}
              onChange={(e) =>
                setQuestion(e.target.value)
              }
              maxLength={1000}
              disabled={loading || historyLoading}
              required
            />

            <button
              type="submit"
              className="send-button"
              disabled={
                loading ||
                historyLoading ||
                !question.trim()
              }
              aria-label="Send question"
            >
              <Send size={21} />
            </button>
          </form>

          <p className="chat-disclaimer">
            AI responses may contain mistakes.
            Match predictions are statistical estimates.
          </p>
        </>
      )}
    </section>
  );
}

export default Chatbot;
