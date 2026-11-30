import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";

const fmt = (iso) => new Date(iso).toLocaleString();

export default function TasksPage() {
  const { auth } = useAuth();
  return auth.role === "Employee" ? <EmployeeTasks /> : <ReadOnlyTasks role={auth.role} />;
}

/* ---------------- Employee: create + edit own tasks ---------------- */
function EmployeeTasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, p] = await Promise.all([api("/tasks"), api("/projects")]);
      setTasks(t);
      setProjects(p);
      setProjectId((cur) => cur || p.find((x) => x.isPersonalProject)?.id || p[0]?.id || "");
    } catch (e) { setError(e.message); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function run(fn) {
    setError(""); setBusy(true);
    try { await fn(); } catch (e) {
      setError(e.status === 409
        ? "This task was changed elsewhere. It has been reloaded; please try again."
        : e.message);
      if (e.status === 409) { setEditingId(null); await load(); }
    } finally { setBusy(false); }
  }

  const create = (e) => {
    e.preventDefault();
    run(async () => {
      await api("/tasks", { method: "POST", body: { projectId, description: description.trim() } });
      setDescription("");
      await load();
    });
  };

  const save = (task) =>
    run(async () => {
      const updated = await api(`/tasks/${task.id}`, {
        method: "PUT",
        body: { description: draft.trim(), version: task.version }, // version the user SAW
      });
      setTasks((list) => list.map((t) => (t.id === updated.id ? updated : t)));
      setEditingId(null);
    });

  return (
    <div className="panel">
      <h1>My tasks</h1>

      <section>
        <h2>Add a task</h2>
        <form onSubmit={create}>
          <label>Project
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}{p.isPersonalProject ? " (personal)" : ""}</option>
              ))}
            </select>
          </label>
          <label>What did you work on?
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                      maxLength={1000} rows={3} required />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={busy || !projectId}>{busy ? "Saving..." : "Add task"}</button>
        </form>
      </section>

      <section>
        <h2>Your entries</h2>
        {tasks.length === 0 ? <p className="hint">No tasks yet.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Project</th><th>Description</th><th>Updated</th><th /></tr></thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td>{t.projectName}</td>
                    <td>
                      {editingId === t.id
                        ? <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} rows={3} />
                        : t.description}
                    </td>
                    <td>{fmt(t.updatedAt)}</td>
                    <td className="actions">
                      {editingId === t.id ? (
                        <>
                          <button className="small" disabled={busy || !draft.trim()} onClick={() => save(t)}>Save</button>
                          <button className="small secondary" onClick={() => setEditingId(null)}>Cancel</button>
                        </>
                      ) : (
                        <button className="small secondary"
                                onClick={() => { setEditingId(t.id); setDraft(t.description); }}>Edit</button>
                      )}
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

/* ---------------- Manager / SuperAdmin: read-only with filters ---------------- */
function ReadOnlyTasks({ role }) {
  const [tasks, setTasks] = useState([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/tasks").then(setTasks).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  // Filter options come from what the server already allowed us to see.
  const projectOptions = useMemo(
    () => [...new Map(tasks.map((t) => [t.projectId, t.projectName]))], [tasks]);
  const employeeOptions = useMemo(
    () => [...new Map(tasks.map((t) => [t.createdById, t.createdByName]))], [tasks]);

  const shown = tasks.filter((t) =>
    (!projectFilter || t.projectId === projectFilter) &&
    (!employeeFilter || t.createdById === employeeFilter));

  return (
    <div className="panel">
      <h1>{role === "SuperAdmin" ? "All tasks" : "My team's tasks"}</h1>
      {error && <p className="error">{error}</p>}

      <div className="inline-form">
        <select value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)}>
          <option value="">All employees</option>
          {employeeOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
          <option value="">All projects</option>
          {projectOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>

      {loading ? <p>Loading...</p> : shown.length === 0 ? <p className="hint">No tasks to show.</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Project</th><th>Description</th><th>Created</th></tr></thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id}>
                  <td>{t.createdByName}</td>
                  <td>{t.projectName}</td>
                  <td>{t.description}</td>
                  <td>{fmt(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
