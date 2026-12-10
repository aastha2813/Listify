import { useState } from "react";
import { useAuth } from "../auth/AuthContext";

function AuthPage() {
  const { login, signup } = useAuth();

  const [mode, setMode] = useState("login"); // "login" or "signup"
  const [familyCode, setFamilyCode] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isSignup = mode === "signup";

  const switchMode = (newMode) => {
    setMode(newMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setSubmitting(true);

      if (isSignup) {
        if (!name.trim() || !password) {
          throw new Error("Please enter a username and password.");
        }
        await signup(name.trim(), password);
      } else {
        if (!familyCode.trim() || !name.trim()) {
          throw new Error("Please enter the family code and your name.");
        }
        await login(familyCode.trim(), name.trim());
      }
      // On success, App.jsx switches to the dashboard automatically
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-icon">🏠</span>
          <h1>Listify</h1>
          <p>Family To-Do Lists</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={!isSignup ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("login")}
          >
            Log in
          </button>

          <button
            type="button"
            className={isSignup ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("signup")}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {!isSignup && (
            <label className="auth-label">
              Family code
              <input
                className="auth-input"
                type="text"
                placeholder="e.g. 69D50C43"
                value={familyCode}
                onChange={(e) => setFamilyCode(e.target.value)}
                autoCapitalize="characters"
              />
            </label>
          )}

          <label className="auth-label">
            {isSignup ? "Username" : "Your name"}
            <input
              className="auth-input"
              type="text"
              placeholder={isSignup ? "e.g. aastha" : "e.g. Mummy"}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoCapitalize="none"
              autoComplete="username"
            />
          </label>

          {isSignup && (
            <label className="auth-label">
              Password
              <input
                className="auth-input"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </label>
          )}

          {isSignup && (
            <p className="auth-hint">
              A new family will be created for you, with its own family code
              shown on the home page.
            </p>
          )}

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting
              ? "Please wait..."
              : isSignup
              ? "Create account"
              : "Log in"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AuthPage;