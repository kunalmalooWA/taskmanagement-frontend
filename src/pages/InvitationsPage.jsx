import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";

const fmt = (iso) => new Date(iso).toLocaleString();

export default function InvitationsPage() {
  const { auth } = useAuth();
  // Mirrors the server rule: SuperAdmin invites Managers, Manager invites Employees.
  const targetRole = auth.role === "SuperAdmin" ? "Manager" : "Employee";

  const [items, setItems] = useState([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null); // { type, text, link? }

  const load = useCallback(async () => {
    try {
      setItems(await api("/invitations"));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Shared result handling for create + resend (same response shape).
  function showResult(res, verb) {
    const link = res.devToken
      ? `${window.location.origin}/accept-invite?token=${res.devToken}`
      : null;
    setNotice(
      res.emailSent
        ? { type: "success", text: `Invitation ${verb} to ${res.invitation.email}.`, link }
        : { type: "warning", text: `Invitation saved but the email failed. Use Resend, or share the link manually.`, link }
    );
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError(""); setNotice(null); setBusy(true);
    try {
      const res = await api("/invitations", { method: "POST", body: { email: email.trim() } });
      showResult(res, "sent");
      setEmail("");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResend(id) {
    setError(""); setNotice(null); setBusy(true);
    try {
      showResult(await api(`/invitations/${id}/resend`, { method: "POST" }), "resent");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(id) {
    if (!window.confirm("Revoke this invitation? The link will stop working.")) return;
    setError(""); setNotice(null); setBusy(true);
    try {
      await api(`/invitations/${id}/revoke`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h1>Invitations</h1>

      <section>
        <h2>Invite a {targetRole.toLowerCase()}</h2>
        <form className="inline-form" onSubmit={handleCreate}>
          <input
            type="email"
            placeholder={`${targetRole.toLowerCase()}@company.com`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={256}
            required
          />
          <button type="submit" disabled={busy}>{busy ? "Working..." : "Send invitation"}</button>
        </form>
        <p className="hint">They will join as <b>{targetRole}</b>. The role is set by the server, not by this form.</p>

        {error && <p className="error">{error}</p>}
        {notice && (
          <div className={`notice ${notice.type}`}>
            <p>{notice.text}</p>
            {notice.link && (
              <p className="hint">
                Dev link: <a href={notice.link}>{notice.link}</a>
                <button className="secondary small" onClick={() => navigator.clipboard.writeText(notice.link)}>
                  Copy
                </button>
              </p>
            )}
          </div>
        )}
      </section>

      <section>
        <h2>Sent invitations</h2>
        {loading ? <p>Loading...</p> : items.length === 0 ? (
          <p className="hint">No invitations yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Email</th><th>Role</th><th>Status</th><th>Expires</th><th /></tr>
              </thead>
              <tbody>
                {items.map((i) => {
                  const canAct = i.status === "Pending" || i.status === "Expired";
                  return (
                    <tr key={i.id}>
                      <td>{i.email}</td>
                      <td>{i.role}</td>
                      <td><span className={`badge ${i.status.toLowerCase()}`}>{i.status}</span></td>
                      <td>{fmt(i.expiresAt)}</td>
                      <td className="actions">
                        {canAct && (
                          <>
                            <button className="small" disabled={busy} onClick={() => handleResend(i.id)}>Resend</button>
                            <button className="small secondary" disabled={busy} onClick={() => handleRevoke(i.id)}>Revoke</button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
