import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";

export default function ProjectDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [roster, setRoster] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, r] = await Promise.all([api(`/projects/${id}`), api("/roster")]);
      setProject(p); setRoster(r);
    } catch (e) { setError(e.message); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (!project) return <div className="panel">{error ? <p className="error">{error}</p> : "Loading..."}</div>;

  const activeIds = new Set(project.members.filter((m) => m.isActive).map((m) => m.userId));
  const addable = roster.filter((r) => !activeIds.has(r.id));

  function toggle(uid) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(uid) ? next.delete(uid) : next.add(uid);
      return next;
    });
  }

  async function run(fn) {
    setError(""); setBusy(true);
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  const addSelected = () => run(async () => {
    setProject(await api(`/projects/${id}/members`, { method: "POST", body: { memberIds: [...selected] } }));
    setSelected(new Set());
  });

  const remove = (uid) => run(async () => {
    await api(`/projects/${id}/members/${uid}`, { method: "DELETE" });
    await load();
  });

  return (
    <div className="panel">
      <p><Link to="/projects">&larr; Projects</Link></p>
      <h1>{project.name}</h1>
      {error && <p className="error">{error}</p>}

      <section>
        <h2>Members</h2>
        {project.members.length === 0 ? <p className="hint">No members yet.</p> : (
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Status</th><th /></tr></thead>
            <tbody>
              {project.members.map((m) => (
                <tr key={m.userId}>
                  <td>{m.fullName}</td>
                  <td>{m.email}</td>
                  <td><span className={`badge ${m.isActive ? "accepted" : "revoked"}`}>{m.isActive ? "Active" : "Removed"}</span></td>
                  <td className="actions">
                    {m.isActive && (
                      <button className="small secondary" disabled={busy} onClick={() => remove(m.userId)}>Remove</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Add from your roster</h2>
        {addable.length === 0 ? <p className="hint">Everyone on your roster is already in this project.</p> : (
          <>
            {addable.map((emp) => (
              <label key={emp.id} className="check">
                <input type="checkbox" checked={selected.has(emp.id)} onChange={() => toggle(emp.id)} />
                {emp.fullName} <span className="hint">{emp.email}</span>
              </label>
            ))}
            <button className="small" disabled={busy || selected.size === 0} onClick={addSelected}>
              Add selected ({selected.size})
            </button>
          </>
        )}
      </section>
    </div>
  );
}
