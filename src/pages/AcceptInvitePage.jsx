import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export default function AcceptInvitePage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();
  const location = useLocation();
  const { auth, isAuthenticated } = useAuth();

  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const [loading, setLoading] = useState(false);
  const [declined, setDeclined] = useState(false);

  if (!token) {
    return (
      <div className="card">
        <h1>Invalid link</h1>
        <p>This invitation link is missing its token. Open the link from your email again.</p>
      </div>
    );
  }

  if (declined) {
    return (
      <div className="card">
        <h1>Invitation declined</h1>
        <p>You can close this page.</p>
      </div>
    );
  }

  async function run(action, onDone) {
    setError("");
    setLoading(true);
    try {
      await action();
      onDone();
    } catch (err) {
      // 409 on /accept = an account with this email already exists
      if (err.status === 409) setAccountExists(true);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    run(
      () => api("/invitations/accept", {
        method: "POST",
        auth: false,
        body: { token, fullName: fullName.trim(), password },
      }),
      () => navigate("/login", { replace: true, state: { message: "Account created. Please log in." } })
    );
  }

  const acceptAsExisting = () =>
    run(
      () => api("/invitations/accept-existing", { method: "POST", body: { token } }),
      () => navigate("/", { replace: true })
    );

  const decline = () =>
    run(
      () => api("/invitations/decline", { method: "POST", auth: false, body: { token } }),
      () => setDeclined(true)
    );

  // Already logged in: they can only accept as an existing user (email must match the invite).
  if (isAuthenticated) {
    return (
      <div className="card">
        <h1>Accept invitation</h1>
        <p>You are logged in as <b>{auth.fullName}</b>. Accept this invitation with your existing account?</p>
        {error && <p className="error">{error}</p>}
        <button onClick={acceptAsExisting} disabled={loading}>Accept invitation</button>
        <button className="secondary" onClick={decline} disabled={loading}>Decline</button>
      </div>
    );
  }

  return (
    <div className="card">
      <h1>Join Task Management</h1>
      <p>Set your name and password to accept the invitation.</p>

      <form onSubmit={handleSubmit}>
        <label>Full name
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} required />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                 autoComplete="new-password" required />
        </label>
        <label>Confirm password
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                 autoComplete="new-password" required />
        </label>

        {error && <p className="error">{error}</p>}

        {accountExists && (
          <p>
            <Link to="/login" state={{ from: location.pathname + location.search }}>
              Log in to accept with your existing account
            </Link>
          </p>
        )}

        <button type="submit" disabled={loading}>{loading ? "Creating account..." : "Create account"}</button>
        <button type="button" className="secondary" onClick={decline} disabled={loading}>Decline</button>
      </form>
    </div>
  );
}
