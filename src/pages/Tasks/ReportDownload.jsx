import { useState } from "react";
import { DownloadIcon } from "../../components/Icons";
import { downloadPdf } from "../../api/download";
import "./tasks.css";

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Month picker + download icon.
 * Employee: <ReportDownload />  (always their own tasks)
 * Manager / SuperAdmin: <ReportDownload requireEmployee employeeId={...} employeeName={...} />
 */
export default function ReportDownload({ requireEmployee = false, employeeId = "", employeeName = "" }) {
  const [month, setMonth] = useState(currentMonth);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    if (busy) return;
    setError("");
    if (!MONTH_RE.test(month)) return setError("Choose a month (YYYY-MM).");
    if (requireEmployee && !employeeId) return setError("Choose an employee in the filter first.");

    setBusy(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const qs = new URLSearchParams({ month, tz });
      if (requireEmployee) qs.set("employeeId", employeeId);
      const who = requireEmployee && slug(employeeName) ? `-${slug(employeeName)}` : "";
      await downloadPdf(`/reports/tasks?${qs}`, `tasks-${month}${who}.pdf`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tasks-page report-download">
      <input
        type="month"
        aria-label="Report month"
        placeholder="YYYY-MM"
        value={month}
        onChange={(e) => setMonth(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); download(); } }}
        max="9999-12"
      />
      <button type="button" className="icon-btn primary" aria-busy={busy}
              aria-label={`Download PDF report for ${month}`} title="Download PDF"
              disabled={busy} onClick={download}>
        <DownloadIcon />
      </button>
      {error && <p className="report-error" role="alert">{error}</p>}
    </div>
  );
}
