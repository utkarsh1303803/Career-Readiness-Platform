import ExcelJS from "exceljs";
import type { Entry, Job } from "./shared";

const stamp = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});
// Excel dates have no timezone. Store the Indian wall time for sorting and display.
const india = (iso: string) => new Date(Date.parse(iso) + 330 * 60000);
const label = (s: string) =>
  s
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());
export async function workbook(job: Job, entries: Entry[], scope: string) {
  const book = new ExcelJS.Workbook();
  const now = stamp.format(new Date());
  function sheet(name: string, headers: string[], widths: number[]) {
    const ws = book.addWorksheet(name, {
      views: [{ state: "frozen", xSplit: 2, ySplit: 4, showGridLines: false }],
    });
    widths.forEach((w, i) => {
      ws.getColumn(i + 1).width = w;
    });
    ws.mergeCells(2, 1, 2, headers.length);
    ws.mergeCells(3, 1, 3, headers.length);
    ws.getCell("A2").value =
      job.company.name + " / " + job.title + " / " + name;
    ws.getCell("A3").value =
      scope +
      "  |  " +
      entries.length +
      " applications  |  " +
      now +
      " IST  |  Posting #" +
      job.id;
    ws.getRow(2).height = 32;
    ws.getRow(3).height = 24;
    ws.getRow(4).values = headers;
    ws.getRow(4).height = 28;
    for (const n of [2, 3, 4]) {
      const row = ws.getRow(n);
      row.eachCell((cell) => {
        cell.font = {
          name: "Helvetica Neue",
          bold: n !== 3,
          size: n === 2 ? 14 : 10,
          color: { argb: n === 3 ? "FF294765" : "FFFFFFFF" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: n === 2 ? "FF102B49" : n === 3 ? "FFE8F0FA" : "FF275778",
          },
        };
        cell.alignment = { vertical: "middle", indent: 1, wrapText: true };
      });
    }
    return ws;
  }
  const applicants = sheet(
    "Applicants",
    [
      "Application ID",
      "Candidate",
      "Status",
      "Match",
      "Match band",
      "Applied (IST)",
      "Updated (IST)",
      "Resume",
      "Assessed skills",
      "Skills met",
      "Skills in posting",
      "Recruiter feedback",
      "Evidence / 100",
      "Assessments / 25",
      "Projects / 30",
      "Resume / 25",
      "Certifications / 10",
      "Skill evidence / 10",
      "Scored",
      "Project evaluation / 100",
      "Technical quality / 25",
      "Project relevance / 20",
      "Assessment / 20",
      "Resume relevance / 15",
      "GitHub / 15",
      "Certificates / 5",
    ],
    [
      18, 32, 20, 14, 20, 24, 24, 30, 20, 16, 32, 54, 20, 21, 18, 18, 22, 22,
      22, 26, 24, 24, 22, 24, 20, 20,
    ],
  );
  const skills = sheet(
    "Skill evidence",
    [
      "Application ID",
      "Candidate",
      "Skill",
      "Requirement",
      "Target / 5",
      "Level / 5",
      "Evidence",
      "Result",
      "Coverage",
      "Weight",
    ],
    [18, 32, 28, 20, 16, 16, 24, 20, 16, 14],
  );
  function add(
    ws: ExcelJS.Worksheet,
    values: (string | number | Date | null)[],
  ) {
    const row = ws.addRow(values);
    row.eachCell((cell) => {
      cell.font = {
        name: "Helvetica Neue",
        size: 10,
        color: { argb: "FF142B44" },
      };
      cell.alignment = { vertical: "middle", wrapText: true };
      if (row.number % 2 === 0)
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF0F5FB" },
        };
    });
    return row;
  }
  for (const a of entries) {
    const match = a.match;
    if (!match || a.status === "WITHDRAWN") continue;
    const row = add(applicants, [
      a.id,
      a.studentName,
      label(a.status),
      match.score / 100,
      label(match.band),
      india(a.appliedOn),
      india(a.changedOn),
      a.uploadedResumeName ||
        (a.resumeAttached ? "Profile resume" : "Not attached"),
      match.items.filter((i) => i.evidenceType === "ASSESSED").length,
      match.items.filter((i) => i.status === "MET").length,
      match.items.length,
      a.recruiterNote || "",
      a.evidence?.total ?? null,
      ...(a.evidence?.factors.map((f) => f.points) ?? Array(5).fill(null)),
      a.evidence ? (a.evidence.legacy ? "Retrospective" : "At submission") : "",
      a.evaluation?.total ?? null,
      ...(a.evaluation?.factors.map((f) => f.points) ?? Array(6).fill(null)),
    ]);
    row.getCell(4).numFmt = "0.0%";
    for (const n of [6, 7]) row.getCell(n).numFmt = "dd mmm yyyy hh:mm";
    for (const i of match.items) {
      const detail = add(skills, [
        a.id,
        a.studentName,
        i.skill,
        label(i.requirementType),
        i.requiredLevel,
        i.studentLevel,
        label(i.evidenceType),
        label(i.status),
        i.coverage,
        i.weight,
      ]);
      detail.getCell(9).numFmt = "0.0%";
    }
  }
  for (const ws of [applicants, skills])
    ws.autoFilter = {
      from: { row: 4, column: 1 },
      to: { row: ws.rowCount, column: ws.columnCount },
    };
  return new Blob([await book.xlsx.writeBuffer()], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
