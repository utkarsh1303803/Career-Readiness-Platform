import { useEffect, useRef, useState } from "react";
import { FileText, X } from "lucide-react";
import { date, display, type Job } from "./shared";

import { termLines } from "./Terms";
function rows(j: Job) {
  const { offer, rules } = termLines(j.terms);
  return [
    { text: j.company.name, size: 12, color: "225BE1", bold: true },
    { text: j.title, size: 21, color: "102543", bold: true },
    {
      text: [
        j.location,
        display(j.mode),
        "Apply by " + date(j.deadline) + " IST",
      ].join("  |  "),
      size: 10,
      color: "456080",
      bold: false,
    },
    ...[...offer, ...rules].map((text) => ({
      text,
      size: 10,
      color: "243650",
      bold: false,
    })),
    { text: "Job description", size: 14, color: "225BE1", bold: true },
    ...j.description.split(/\r?\n/).map((text) => ({
      text: text || " ",
      size: 11,
      color: "243650",
      bold: false,
    })),
  ];
}
async function makePdf(job: Job) {
  const [{ default: pdf }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdf.addVirtualFileSystem(fonts);
  return pdf
    .createPdf({
      info: { title: job.title },
      pageMargins: [44, 46, 44, 46],
      defaultStyle: { lineHeight: 1.3 },
      content: rows(job).map(({ text, size, color, bold }) => ({
        text,
        fontSize: size,
        color: "#" + color,
        bold,
        margin: [0, 0, 0, 5] as [number, number, number, number],
      })),
    })
    .getBlob();
}
async function makeWord(job: Job) {
  const { Document, Paragraph, TextRun, Packer } = await import("docx");
  return Packer.toBlob(
    new Document({
      title: job.title,
      sections: [
        {
          children: rows(job).map(
            ({ text, size, color, bold }) =>
              new Paragraph({
                spacing: { after: 100 },
                children: [new TextRun({ text, size: size * 2, color, bold })],
              }),
          ),
        },
      ],
    }),
  );
}

export default function JobDocument({ job }: { job: Job }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const filename =
    job.title.replace(/[^\p{L}\p{N}._ -]/gu, "_") + " - Job Description";
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function preview() {
    const dialog = ref.current!;
    dialog.showModal();
    setError("");
    try {
      const pdf = await makePdf(job);
      if (dialog.open) setUrl(URL.createObjectURL(pdf));
    } catch {
      setError(
        "PDF preview unavailable. You can still download the Word document.",
      );
    }
  }
  async function word() {
    setBusy(true);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await makeWord(job));
      a.download = filename + ".docx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      setError("Word download failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="primary mt-4" onClick={preview}>
        <FileText size={18} />
        Open Job Description
      </button>
      <dialog
        ref={ref}
        aria-label="Job description"
        className="jobDocument"
        onClose={() => setUrl("")}
      >
        <div className="spread">
          <strong>{job.title}</strong>
          <button
            aria-label="Close job description"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="flex flex-wrap gap-5 px-4 pb-4">
          {url && (
            <a href={url} download={filename + ".pdf"}>
              Download PDF
            </a>
          )}
          <button disabled={busy} onClick={word}>
            {busy ? "Preparing Word file..." : "Download Word"}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {url ? (
          <iframe title="Job description PDF" src={url} />
        ) : (
          !error && <p role="status">Preparing PDF...</p>
        )}
      </dialog>
    </>
  );
}
