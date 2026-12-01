import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api/client";
import { ChevronIcon, PlusIcon } from "../../components/Icons";
import { formatDate, groupByDay } from "./dates";
import QuickAdd from "./QuickAdd";
import ReportDownload from "./ReportDownload";
import TaskRow from "./TaskRow";
import "./tasks.css";

const LAST_PROJECT_KEY = "tm.lastProject";
const readLastProject = () => { try { return localStorage.getItem(LAST_PROJECT_KEY); } catch { return null; } };
const writeLastProject = (id) => { try { localStorage.setItem(LAST_PROJECT_KEY, id); } catch { /* ignore */ } };

export default function EmployeeTasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showEarlier, setShowEarlier] = useState(false);
  const addRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const [t, p] = await Promise.all([api("/tasks"), api("/projects")]);
      setTasks(t);
      setProjects(p);
      setProjectId((cur) =>
        cur ||
        p.find((x) => x.id === readLastProject())?.id ||
        p.find((x) => x.isPersonalProject)?.id ||
        p[0]?.id || "");
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Screen-reader confirmation ("Task added"), cleared after a moment.
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(id);
  }, [notice]);

  // Keyboard: N or / jumps to the quick-add field from anywhere (unless you're typing).
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== "n" && key !== "/") return;
      const el = document.activeElement;
      if (el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable)) return;
      e.preventDefault();
      addRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Returns true on success so callers can clear their input.
  async function run(fn) {
    setError(""); setBusy(true);
    try { await fn(); return true; }
    catch (e) {
      if (e.status === 409) {
        setError("This task was changed elsewhere. It has been reloaded; please try again.");
        setEditingId(null);
        await load();
      } else setError(e.message);
      return false;
    } finally { setBusy(false); }
  }

  const create = (description) =>
    run(async () => {
      await api("/tasks", { method: "POST", body: { projectId, description } });
      await load();
      setNotice("Task added");
    });

  const save = (task) => {
    const next = draft.trim();
    if (!next) return;
    if (next === task.description) { setEditingId(null); return; }
    return run(async () => {
      const updated = await api(`/tasks/${task.id}`, {
        method: "PUT",
        body: { description: next, version: task.version }, // version the user SAW
      });
      setTasks((list) => list.map((t) => (t.id === updated.id ? updated : t)));
      setEditingId(null);
      setNotice("Task updated");
    });
  };

  // Soft delete on the server. Sends the version the user SAW, so a stale delete is a 409 like a stale edit.
  const remove = async (task) => {
    const ok = await run(async () => {
      await api(`/tasks/${task.id}?version=${task.version}`, { method: "DELETE" });
      setTasks((list) => list.filter((t) => t.id !== task.id));
      setNotice("Task deleted");
    });
    if (ok) addRef.current?.focus(); // the row is gone, so park focus somewhere useful
    return ok;
  };

  const changeProject = (id) => { setProjectId(id); writeLastProject(id); };
  const startEdit = (task) => { setEditingId(task.id); setDraft(task.description); };

  const days = useMemo(() => groupByDay(tasks), [tasks]);
  const today = days.find((d) => d.isToday);
  const earlier = days.filter((d) => !d.isToday);
  const earlierCount = earlier.reduce((n, d) => n + d.projects.reduce((m, p) => m + p.tasks.length, 0), 0);

  const renderDay = (day) =>
    day.projects.map((p) => (
      <div key={p.id} className="task-group" role="group" aria-label={p.name}>
        <div className="task-group-title">{p.name}</div>
        <ul className="task-list">
          {p.tasks.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              editing={editingId === t.id}
              draft={draft}
              onDraftChange={setDraft}
              busy={busy}
              onEdit={startEdit}
              onCancel={() => setEditingId(null)}
              onSave={save}
              onDelete={remove}
            />
          ))}
        </ul>
      </div>
    ));

  return (
    <div className="panel tasks-page">
      <div className="tasks-head">
        <h1>Today <span className="tasks-date">· {formatDate(new Date())}</span></h1>
        <div className="head-actions">
          <ReportDownload />
          <button type="button" className="icon-btn primary" aria-label="Quick add task" title="Quick add (N)"
                  onClick={() => addRef.current?.focus()}>
            <PlusIcon />
          </button>
        </div>
      </div>

      <QuickAdd
        projects={projects}
        projectId={projectId}
        onProjectChange={changeProject}
        onSubmit={create}
        busy={busy}
        inputRef={addRef}
      />
      <p className="tasks-shortcuts">
        <kbd>N</kbd> jump to add · <kbd>Enter</kbd> add · <kbd>Esc</kbd> clear
      </p>

      {error && <p className="error" role="alert">{error}</p>}
      <p className="sr-only" role="status">{notice}</p>

      {loading ? <p className="hint">Loading...</p> : (
        <>
          {today ? renderDay(today) : (
            <p className="hint">
              {tasks.length === 0
                ? "No tasks yet. Pick a project above and write what you worked on."
                : "Nothing logged today yet."}
            </p>
          )}

          {earlier.length > 0 && (
            <section className="earlier">
              <button type="button" className="earlier-toggle" aria-expanded={showEarlier}
                      aria-controls="earlier-days" onClick={() => setShowEarlier((v) => !v)}>
                <ChevronIcon className={showEarlier ? "chev open" : "chev"} />
                Earlier <span className="count">{earlierCount}</span>
              </button>

              {showEarlier && (
                <div id="earlier-days">
                  {earlier.map((day) => (
                    <section key={day.key} className="day">
                      <h2 className="day-title">{day.label}</h2>
                      {renderDay(day)}
                    </section>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
