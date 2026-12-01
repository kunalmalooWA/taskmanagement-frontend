const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

const dateFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const weekdayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export const formatDate = (d) => dateFmt.format(d);
export const formatTime = (iso) => timeFmt.format(new Date(iso));
export const wasEdited = (t) => new Date(t.updatedAt) - new Date(t.createdAt) > 60_000;

/**
 * Groups tasks by local calendar day (newest first), then by project inside each day
 * (projects ordered by their most recent task).
 */
export function groupByDay(tasks, now = new Date()) {
  const todayKey = dayKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = dayKey(yesterday);

  const days = new Map();
  const sorted = [...tasks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  for (const t of sorted) {
    const d = new Date(t.createdAt);
    const key = dayKey(d);
    if (!days.has(key)) {
      days.set(key, {
        key,
        isToday: key === todayKey,
        label: key === todayKey ? "Today" : key === yesterdayKey ? "Yesterday" : weekdayFmt.format(d),
        projects: new Map(),
      });
    }
    const day = days.get(key);
    if (!day.projects.has(t.projectId)) day.projects.set(t.projectId, { id: t.projectId, name: t.projectName, tasks: [] });
    day.projects.get(t.projectId).tasks.push(t);
  }

  return [...days.values()].map((d) => ({ ...d, projects: [...d.projects.values()] }));
}
