import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";
import ReportDownload from "./ReportDownload";

const fmt = (iso) => new Date(iso).toLocaleString();

/* Manager / SuperAdmin: read-only with filters (unchanged from the original page). */
export default function ReadOnlyTasks({ role }) {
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
      <div className="report-row">
        <h1>{role === "SuperAdmin" ? "All tasks" : "My team's tasks"}</h1>
        <ReportDownload
          requireEmployee
          employeeId={employeeFilter}
          employeeName={employeeOptions.find(([id]) => id === employeeFilter)?.[1] ?? ""}
        />
      </div>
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
