import { ResumeImport } from "./ResumeImport";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Download, Upload, FileCheck2, Trash2 } from "lucide-react";
import { isAxiosError } from "axios";
import { api } from "../../api/client";

const endpoint = "/students/me/resume";
type FileInfo = { filename: string; size: number; revision: string };
export function useResumeFile() {
  return useQuery({
    queryKey: ["resume-file"],
    queryFn: async () =>
      (await api.get<FileInfo | null>(endpoint)).data || null,
  });
}
export function DownloadFile({
  name,
  url = endpoint + "/download",
}: {
  name: string;
  url?: string;
}) {
  const [error, report] = useState(false);
  const [busy, wait] = useState(false);
  async function download() {
    wait(true);
    report(false);
    try {
      const res = await api.get<Blob>(url, {
        responseType: "blob",
        timeout: 60000,
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(res.data);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      report(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div>
      <button type="button" disabled={busy} onClick={download}>
        <Download size={17} />
        {busy ? "Downloading..." : "Download file"}
      </button>
      {error && <em role="alert">Download unavailable. Refresh and retry.</em>}
    </div>
  );
}

export function ResumePreview({
  name,
  source = endpoint + "/download",
}: {
  name: string;
  source?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        <Eye size={17} />
        View resume
      </button>
      {open && (
        <PreviewDialog
          source={source}
          name={name}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function PreviewDialog({
  name,
  source,
  close,
}: {
  name: string;
  source: string;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pdf, setPdf] = useState("");
  const [html, setHtml] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const controller = new AbortController();
    let url = "";
    async function load() {
      const { data } = await api.get<Blob>(source, {
        responseType: "blob",
        signal: controller.signal,
        timeout: 60000,
      });
      if (controller.signal.aborted) return;
      if (/\.pdf$/i.test(name)) {
        url = URL.createObjectURL(data.slice(0, data.size, "application/pdf"));
        setPdf(url);
      } else {
        const { renderAsync } = await import("docx-preview");
        const body = document.implementation.createHTMLDocument().body;
        await renderAsync(data, body, undefined, {
          useBase64URL: true,
          renderAltChunks: false,
        });
        if (!controller.signal.aborted)
          setHtml(
            `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"><style>body{margin:0}.docx-wrapper{align-items:safe center!important}</style>` +
              body.innerHTML,
          );
      }
    }
    load().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [name, source]);
  return (
    <dialog
      className="resumePreview"
      ref={dialog}
      aria-label="Resume preview"
      onClose={close}
    >
      <div>
        <strong>{name}</strong>
        <button type="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
      {failed ? (
        <p role="alert">Preview unavailable. Download the file to view it.</p>
      ) : pdf ? (
        <iframe title="PDF resume" src={pdf} />
      ) : html ? (
        <iframe title="Word resume" sandbox="" srcDoc={html} />
      ) : (
        <p role="status">Loading resume...</p>
      )}
    </dialog>
  );
}

export default function UploadResume() {
  const file = useResumeFile();
  const cache = useQueryClient();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [status, announce] = useState("");
  const current = file.data;
  async function change(selected?: File) {
    report("");
    announce("");
    if (selected) {
      if (
        !/\.(pdf|docx)$/i.test(selected.name) ||
        selected.size === 0 ||
        selected.name.length > 180
      ) {
        report(
          "Choose a non-empty PDF or DOCX with a filename of 180 characters or fewer.",
        );
        return;
      }
      if (selected.size > 5 * 1024 * 1024) {
        report("Your file exceeds 5 MB. Choose a smaller file.");
        return;
      }
      if (
        current &&
        !confirm(
          "Replace " +
            current.filename +
            " with " +
            selected.name +
            "? Submitted applications keep their copies.",
        )
      )
        return;
    } else if (
      !current ||
      !confirm(
        "Remove this upload from your profile? Submitted applications keep their copies.",
      )
    )
      return;
    wait(true);
    try {
      if (selected) {
        const body = new FormData();
        body.append("file", selected);
        const { data } = await api.post<FileInfo>(endpoint, body, {
          timeout: 60000,
        });
        cache.setQueryData(["resume-file"], data);
        announce("Resume uploaded.");
      } else {
        await api.delete(endpoint, { params: { revision: current?.revision } });
        cache.setQueryData(["resume-file"], null);
        announce("Uploaded resume removed.");
      }
    } catch (e) {
      const code = isAxiosError(e) ? e.response?.status : 0;
      report(
        code === 413
          ? "Choose a file up to 5 MB."
          : code === 415
            ? "This document could not be read. Choose a valid, unencrypted PDF or DOCX."
            : "Could not update your resume. Check the file and try again.",
      );
      await file.refetch();
    } finally {
      wait(false);
    }
  }
  return (
    <div className="uploadBox" aria-busy={busy}>
      <h3>Uploaded resume</h3>
      <p>
        PDF or DOCX, up to 5 MB. Private until you attach it to an application.
      </p>
      {file.isError ? (
        <button onClick={() => file.refetch()}>
          Unable to load file. Retry
        </button>
      ) : file.isPending ? (
        <p>Checking for an upload...</p>
      ) : (
        <>
          {current && (
            <p className="fileTitle">
              <FileCheck2 size={20} />
              <strong>{current.filename}</strong>{" "}
              {Math.ceil(current.size / 1024)} KB
            </p>
          )}
          <input
            ref={picker}
            type="file"
            hidden
            aria-label="Resume file"
            accept=".pdf,.docx"
            onChange={(e) => {
              const next = e.target.files?.[0];
              e.target.value = "";
              if (next) void change(next);
            }}
          />
          <div className="fileActions">
            <button
              type="button"
              disabled={busy}
              className="primary"
              onClick={() => picker.current?.click()}
            >
              <Upload size={17} />
              {busy ? "Saving..." : current ? "Replace file" : "Upload resume"}
            </button>
            {current && (
              <>
                <ResumePreview key={current.revision} name={current.filename} />
                <DownloadFile name={current.filename} />
                <ResumeImport
                  key={"import-" + current.revision}
                  revision={current.revision}
                />
                <button type="button" disabled={busy} onClick={() => change()}>
                  <Trash2 size={16} />
                  Remove file
                </button>
              </>
            )}
          </div>
        </>
      )}
      {error && <em role="alert">{error}</em>}
      <span role="status">{status}</span>
    </div>
  );
}
