import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [roster, setRoster] = useState([]);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api("/projects"), api("/roster")])
      .then(([p, r]) => { setProjects(p); setRoster(r); })
      .catch((e) => setError(e.message));
  }, []);

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const created = await api("/projects", {
        method: "POST",
        body: { name: name.trim(), memberIds: [...selected] },
      });
      navigate(`/projects/${created.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h1>Projects</h1>

      <section>
        <h2>Create a project</h2>
        <form onSubmit={handleCreate}>
          <label>Project name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required />
          </label>

          <fieldset className="pick">
            <legend>Add employees (optional)</legend>
            {roster.length === 0 ? (
              <p className="hint">Your roster is empty. Invite employees first; they appear here after accepting.</p>
            ) : roster.map((emp) => (
              <label key={emp.id} className="check">
                <input type="checkbox" checked={selected.has(emp.id)} onChange={() => toggle(emp.id)} />
                {emp.fullName} <span className="hint">{emp.email}</span>
              </label>
            ))}
          </fieldset>

          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={busy}>{busy ? "Creating..." : "Create project"}</button>
        </form>
      </section>

      <section>
        <h2>Your projects</h2>
        <ul>
          {projects.map((p) => (
            <li key={p.id}>
              {p.isPersonalProject ? `${p.name} (personal)` : <Link to={`/projects/${p.id}`}>{p.name}</Link>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
