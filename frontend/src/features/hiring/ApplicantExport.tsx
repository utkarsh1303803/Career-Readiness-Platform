import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import type { Entry, Job } from "./shared";

type Props = {
  job: Job;
  rows: Entry[];
  shown: Entry[];
  ids: number[];
  refresh: () => Promise<Entry[]>;
};

export default function ApplicantExport({
  job,
  rows,
  shown,
  ids,
  refresh,
}: Props) {
  const [scope, choose] = useState("shortlisted");
  const [busy, wait] = useState(false);
  const [message, report] = useState("");
  const active = (a: Entry) => a.status !== "WITHDRAWN" && !!a.match;
  const selected = new Set(ids);
  const options = [
    {
      key: "shortlisted",
      label: "All shortlisted",
      data: rows.filter((a) => active(a) && a.status === "SHORTLISTED"),
    },
    { key: "filtered", label: "Filtered results", data: shown.filter(active) },
    {
      key: "selected",
      label: "Selected candidates",
      data: shown.filter((a) => active(a) && selected.has(a.id)),
    },
    { key: "all", label: "All applicants", data: rows.filter(active) },
  ];
  const option = options.find((o) => o.key === scope)!;
  async function download() {
    wait(true);
    report("");
    try {
      const { workbook } = await import("./applicantWorkbook");
      const latest = await refresh();
      const current = new Map(latest.map((a) => [a.id, a]));
      if (
        latest.length !== rows.length ||
        rows.some((a) => current.get(a.id)?.status !== a.status)
      ) {
        report(
          "Applications changed. Review the updated list and export again.",
        );
        return;
      }
      const entries = option.data.map((a) => current.get(a.id)!).filter(active);
      if (!entries.length) {
        report("No applications to export.");
        return;
      }
      const blob = await workbook(job, entries, option.label);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download =
        job.title.replace(/[^\p{L}\p{N} ._-]/gu, "_").slice(0, 80) +
        "-" +
        job.id +
        "-" +
        scope +
        ".xlsx";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      report(
        "Download started for " +
          entries.length +
          " " +
          (entries.length === 1 ? "application." : "applications."),
      );
    } catch {
      report("Export failed. Refresh the applicant list and try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="excelExport">
      <div className="spread">
        <label>
          Excel export
          <select
            disabled={busy}
            value={scope}
            onChange={(e) => {
              choose(e.target.value);
              report("");
            }}
          >
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label} ({o.data.length})
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="primary"
          disabled={busy || !option.data.length}
          onClick={download}
        >
          <FileSpreadsheet size={18} />
          {busy ? "Preparing Excel..." : "Export Excel"}
        </button>
      </div>
      <p>
        Withdrawn applications are excluded. All applicants and all shortlisted
        cover this entire posting.
      </p>
      <span role="status">{message}</span>
    </section>
  );
}
