import { useRef, useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  LoaderCircle,
  X,
  Download,
} from "lucide-react";
import apiClient from "../apiClient";

export type ImportKind = "projects" | "events";
type Report = {
  created: number;
  skipped: number;
  results: {
    row: number;
    label: string;
    status: string;
    errors: string[];
    warnings: string[];
  }[];
};

const config: Record<
  ImportKind,
  {
    title: string;
    noun: string;
    required: string;
    optional: string;
    notes: string;
    template: string[][];
  }
> = {
  projects: {
    title: "Import projects",
    noun: "project",
    required: "Project Name, Description, Tech Stack.",
    optional:
      "Domains, GitHub Link, Deployment Link, Team Members (member login emails). Separate multiple values with commas or semicolons.",
    notes:
      "Unknown domains are created; projects without a domain go to General. Team member emails without an account are reported and ignored. Projects whose name already exists are skipped.",
    template: [
      [
        "Project Name",
        "Description",
        "Tech Stack",
        "Domains",
        "GitHub Link",
        "Deployment Link",
        "Team Members",
      ],
      [
        "CSESA Website",
        "Official website of the CSE Students Association.",
        "React, TypeScript, Node.js, MySQL",
        "Web Development",
        "https://github.com/CSESA-IITI/CSESA-Website",
        "https://example.com",
        "member1@iiti.ac.in; member2@iiti.ac.in",
      ],
    ],
  },
  events: {
    title: "Import events",
    noun: "event",
    required: "Title, Description, Date, Location.",
    optional:
      "Time (18:30 or 6:30 PM), Image URL (public image URL or existing uploads filename).",
    notes:
      "Date may be YYYY-MM-DD (2025-03-05) or DD/MM/YYYY, day first (05/03/2025 is 5 March). Times are read as IST; without a time the event is set to 00:00. Events with the same title and date as an existing event are skipped.",
    template: [
      ["Title", "Description", "Date", "Time", "Location", "Image URL"],
      [
        "Orientation 2025",
        "Welcome session for first-year students.",
        "2025-03-05",
        "18:30",
        "LHC 101",
        "",
      ],
    ],
  },
};

const toCsv = (rows: string[][]) =>
  rows
    .map((row) =>
      row
        .map((cell) =>
          /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell,
        )
        .join(","),
    )
    .join("\r\n") + "\r\n";

export default function ImportContentModal({
  kind,
  onClose,
  onImported,
}: {
  kind: ImportKind;
  onClose: () => void;
  onImported?: () => void;
}) {
  const c = config[kind];
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  function downloadTemplate() {
    const url = URL.createObjectURL(
      new Blob([toCsv(c.template)], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${kind}-import-template.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    setError("");
    setReport(null);
    const data = new FormData();
    data.append("file", file);
    try {
      const response = await apiClient.post(`/admin/${kind}/import/`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setReport(response.data);
      if (response.data?.created) onImported?.();
    } catch (err: unknown) {
      const response = err as { response?: { data?: { detail?: string } } };
      setError(
        response.response?.data?.detail ||
          `Import failed. No ${c.noun}s were created; check the file and try again.`,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="content-import-title"
        className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 border border-blue-400/25 rounded-3xl p-5 sm:p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto text-white shadow-2xl shadow-blue-950/60 text-left"
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-cyan-400/10 border border-cyan-300/20 p-3 text-cyan-300">
              <UploadCloud size={26} />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300 mb-1">
                Bulk upload
              </p>
              <h2 id="content-import-title" className="text-2xl font-bold">
                {c.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close import dialog"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>
        <p className="text-slate-300 text-sm leading-relaxed mb-4">
          Export your spreadsheet as UTF-8 CSV. Required columns: {c.required}{" "}
          Maximum 500 {c.noun}s and 2 MB per file.
        </p>
        <p className="text-slate-400 text-sm leading-relaxed mb-4">
          Optional columns: {c.optional}
        </p>
        <p className="text-amber-200/90 text-sm leading-relaxed mb-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
          {c.notes}
        </p>
        <button
          type="button"
          onClick={downloadTemplate}
          className="mb-5 inline-flex items-center gap-2 rounded-xl border border-cyan-300/30 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-300/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          <Download size={16} />
          Download CSV template
        </button>
        <form onSubmit={submit} className="space-y-4">
          <div
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${file ? "border-emerald-400/50 bg-emerald-400/5" : "border-blue-400/35 bg-blue-400/5"}`}
          >
            <div
              className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${file ? "bg-emerald-400/15 text-emerald-300" : "bg-blue-400/15 text-blue-300"}`}
            >
              {file ? <FileSpreadsheet size={26} /> : <UploadCloud size={26} />}
            </div>
            <p className="font-semibold text-slate-100 mb-1">
              {file
                ? "Your file is ready"
                : `Select your ${c.noun} spreadsheet`}
            </p>
            <p id="content-csv-help" className="text-xs text-slate-400 mb-4">
              UTF-8 CSV · Up to 2 MB · 500 {c.noun}s
            </p>
            <input
              ref={fileInput}
              aria-label={`${c.title} CSV`}
              aria-describedby="content-csv-help"
              type="file"
              accept=".csv,text/csv"
              disabled={busy}
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setReport(null);
                setError("");
              }}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/15 hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <UploadCloud size={18} />
              {file ? "Choose another CSV" : "Choose CSV file"}
            </button>
            <p
              className={`mt-3 text-sm break-all ${file ? "text-emerald-300" : "text-slate-500"}`}
            >
              {file
                ? `${file.name} · ${(file.size / 1024).toFixed(1)} KB`
                : "No file selected"}
            </p>
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200"
            >
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="px-5 py-3 bg-slate-800 border border-slate-600 hover:bg-slate-700 rounded-xl font-medium focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50"
            >
              Close
            </button>
            <button
              disabled={!file || busy || !!report}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 rounded-xl font-semibold shadow-lg shadow-blue-600/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed"
            >
              {busy ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <UploadCloud size={18} />
              )}
              {busy ? "Importing…" : c.title}
            </button>
          </div>
        </form>
        {report && (
          <div aria-live="polite" className="mt-5">
            <div className="flex flex-wrap gap-3">
              <p className="flex items-center gap-2 rounded-xl bg-emerald-400/10 border border-emerald-400/25 px-4 py-3 font-semibold text-emerald-300">
                <CheckCircle2 size={18} />
                Created {report.created}
              </p>
              <p className="rounded-xl bg-amber-400/10 border border-amber-400/25 px-4 py-3 font-semibold text-amber-200">
                Skipped {report.skipped}
              </p>
            </div>
            <ul className="mt-3 space-y-3 text-sm">
              {report.results.map((r) => (
                <li
                  key={r.row}
                  className="rounded-xl border border-slate-700 bg-slate-950/40 p-3 break-words"
                >
                  <p>
                    Row {r.row}: {r.label || "(untitled)"} — {r.status}
                  </p>
                  {r.errors.map((message, i) => (
                    <p key={i} className="text-red-400">
                      {message}
                    </p>
                  ))}
                  {r.warnings.map((message, i) => (
                    <p key={i} className="text-amber-300">
                      {message}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
