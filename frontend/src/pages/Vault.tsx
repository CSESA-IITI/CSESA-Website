
import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  ShieldCheck,
  LockKeyhole,
  Upload,
  FileText,
  Trash2,
  Eye,
  Clock,
  FolderLock,
  RefreshCw,
  X,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import vaultService, {
  VaultFile,
  VaultAudit,
  VaultAccess,
  VaultMember,
  VaultAccessRequest,
} from "../services/vaultService";
import SecurePdfViewer from "../components/SecurePdfViewer";

const categories = [
  { value: "INTERNSHIP", label: "Internship Materials" },
  { value: "INTERVIEW", label: "Interview Experiences" },
  { value: "INTERNAL", label: "Internal Resources" },
  { value: "OTHER", label: "Other" },
];

const formatSize = (bytes: number) => {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function Vault() {
  const { user, isLoading } = useAuth();
  const { addToast } = useToast();

  const [files, setFiles] = useState<VaultFile[]>([]);
  const [logs, setLogs] = useState<VaultAudit[]>([]);
  const [busy, setBusy] = useState(false);
  const [access, setAccess] = useState<VaultAccess | null>(null);
  const [members, setMembers] = useState<VaultMember[]>([]);
  const [permissionBusy, setPermissionBusy] = useState<number | null>(null);
  const [grantEmail, setGrantEmail] = useState("");
  const [grantView, setGrantView] = useState(true);
  const [grantEdit, setGrantEdit] = useState(false);
  const [grantBusy, setGrantBusy] = useState(false);
  const [myRequests, setMyRequests] = useState<VaultAccessRequest[]>([]);
  const [accessRequests, setAccessRequests] = useState<VaultAccessRequest[]>([]);
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("INTERNSHIP");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [activeFile, setActiveFile] = useState<VaultFile | null>(null);
  const [documentUrl, setDocumentUrl] = useState("");

  const allowed = Boolean(access?.can_view);
  const canEdit = Boolean(access?.can_edit);
  const canManage = Boolean(access?.can_manage);

  const loadVault = useCallback(async () => {
    setBusy(true);

    try {
      const [fileData, logData] = await Promise.all([
        vaultService.getFiles(),
        vaultService.getAuditLogs(),
      ]);

      setFiles(fileData);
      setLogs(logData);
    } catch {
      addToast({
        type: "error",
        title: "Vault unavailable",
        message: "Unable to load secure resources.",
      });
    } finally {
      setBusy(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    vaultService.getAccess().then(async (result) => {
      if (!active) return;
      setAccess(result);
      if (result.can_view) void loadVault();
      const mine = await vaultService.getMyRequests();
      if (active) setMyRequests(mine);
      if (result.can_manage) {
        const [people, requests] = await Promise.all([vaultService.getMembers(), vaultService.getAccessRequests()]);
        if (active) { setMembers(people); setAccessRequests(requests); }
      }
    }).catch(() => {
      if (active) setAccess({ can_view: false, can_edit: false, can_manage: false });
    });
    return () => { active = false; };
  }, [user, loadVault]);

  useEffect(() => {
    return () => {
      if (documentUrl) URL.revokeObjectURL(documentUrl);
    };
  }, [documentUrl]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080d17]" />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!access) {
    return <div className="min-h-screen bg-[#080d17]" />;
  }

  const submitAccessRequest = async (level: "VIEW" | "EDIT") => {
    setRequestBusy(true);
    try {
      await vaultService.requestAccess(level, requestMessage);
      setRequestMessage("");
      setMyRequests(await vaultService.getMyRequests());
      addToast({ type: "success", title: "Request submitted", message: "Your request is waiting for lead approval." });
    } catch (error: any) {
      addToast({ type: "error", title: "Request not submitted", message: error?.response?.data?.detail || error?.response?.data?.message || "Please try again." });
    } finally { setRequestBusy(false); }
  };

  const reviewRequest = async (requestId: number, decision: "APPROVE" | "REJECT") => {
    try {
      await vaultService.reviewAccessRequest(requestId, decision);
      setAccessRequests(await vaultService.getAccessRequests());
      addToast({ type: "success", title: decision === "APPROVE" ? "Request approved" : "Request rejected" });
    } catch {
      addToast({ type: "error", title: "Could not review request" });
    }
  };

  if (!allowed && !canManage) {
    const pending = myRequests.some((r) => r.status === "PENDING");
    return (
      <main className="min-h-screen bg-[#080d17] px-4 pb-24 pt-32 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl border border-cyan-300/20 bg-white/[0.03] p-8">
          <ShieldCheck className="mb-5 text-cyan-300" size={34} />
          <h1 className="text-3xl font-black">Vault access required</h1>
          <p className="mt-3 text-slate-400">You can request access from the association leads. Your vault will unlock after approval.</p>
          <textarea value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} maxLength={1000} placeholder="Optional note for the lead" className="mt-6 w-full rounded-xl border border-white/10 bg-[#0b1320] p-4 text-sm outline-none" rows={3} />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button disabled={requestBusy || pending} onClick={() => void submitAccessRequest("VIEW")} className="rounded-xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 disabled:opacity-50">
              Request view access
            </button>
            <button disabled={requestBusy || pending} onClick={() => void submitAccessRequest("EDIT")} className="rounded-xl border border-violet-300/40 bg-violet-300/10 px-5 py-3 font-bold text-violet-100 disabled:opacity-50">
              Request view + edit access
            </button>
          </div>
          {pending && <p className="mt-3 text-sm text-amber-200">You already have a request pending approval.</p>}
          <div className="mt-6 space-y-2">
            {myRequests.map((r) => <p key={r.id} className="rounded-lg border border-white/10 p-3 text-sm text-slate-300">{r.requested_level} access · <span className="font-semibold">{r.status}</span></p>)}
          </div>
        </div>
      </main>
    );
  }

  const handleUpload = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    // Save the form reference before awaiting the upload request.
    const form = event.currentTarget;

    if (!selectedFile) {
      addToast({
        type: "error",
        title: "No document selected",
        message: "Choose a PDF file first.",
      });
      return;
    }

    if (
      selectedFile.type !== "application/pdf" ||
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      addToast({
        type: "error",
        title: "Invalid file",
        message: "Only PDF files are accepted.",
      });
      return;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      addToast({
        type: "error",
        title: "File too large",
        message: "Maximum file size is 20 MB.",
      });
      return;
    }

    setBusy(true);

    try {
      await vaultService.uploadFile(
        title,
        description,
        category,
        selectedFile
      );

      setTitle("");
      setDescription("");
      setSelectedFile(null);
      form.reset();

      addToast({
        type: "success",
        title: "Resource uploaded",
        message: "The secure resource is now available.",
      });

      // Refresh separately so a list-refresh failure cannot report
      // a successfully stored PDF as a failed upload.
      try {
        const updatedFiles = await vaultService.getFiles();
        setFiles(updatedFiles);
      } catch (refreshError) {
        console.error("Vault refresh failed:", refreshError);
        addToast({
          type: "warning",
          title: "Upload complete",
          message: "The PDF was uploaded, but the list could not refresh. Use Refresh to reload it.",
        });
      }
    } catch (error: any) {
      console.error("Vault upload failed:", error);
      addToast({
        type: "error",
        title: "Upload failed",
        message:
          error?.response?.data?.detail ||
          error?.response?.data?.message ||
          error?.message ||
          "Could not upload this resource.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleView = async (file: VaultFile) => {
    try {
      const blob = await vaultService.viewFile(file.id);
      const url = URL.createObjectURL(blob);

      setDocumentUrl(url);

      setActiveFile(file);

      const updatedLogs = await vaultService.getAuditLogs();
      setLogs(updatedLogs);
    } catch {
      addToast({
        type: "error",
        title: "Cannot open document",
        message: "The secure resource could not be loaded.",
      });
    }
  };

  const closeViewer = () => {
    // The documentUrl effect owns URL cleanup. Do not revoke it here too.
    setActiveFile(null);
    setDocumentUrl("");
  };

  const handleDelete = async (file: VaultFile) => {
    if (
      !window.confirm(
        `Permanently delete "${file.title}"?`
      )
    ) {
      return;
    }

    try {
      await vaultService.deleteFile(file.id);

      addToast({
        type: "success",
        title: "Resource deleted",
      });

      await loadVault();
    } catch {
      addToast({
        type: "error",
        title: "Delete failed",
        message: "Could not delete this resource.",
      });
    }
  };

  const watermark =
    `${user.email} • ${new Date().toLocaleString()}`;

  return (
    <main
      className="min-h-screen overflow-hidden bg-[#080d17]
        px-4 pb-24 pt-32 text-white md:px-8"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-6
          md:flex-row md:items-end">

          <div>
            <div className="mb-4 flex items-center gap-2
              text-xs font-bold tracking-[0.3em] text-cyan-300">
              <ShieldCheck size={17} />
              RESTRICTED RESOURCE ACCESS
            </div>

            <h1 className="text-4xl font-black tracking-tight
              md:text-6xl">
              Secure <span className="text-cyan-300">Vault.</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-6
              text-slate-400">
              A private workspace for CSESA coordinator resources,
              internship material and internal documents.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl
            border border-cyan-300/20 bg-cyan-300/5 p-4">
            <LockKeyhole className="text-cyan-300" size={25} />
            <div>
              <p className="text-sm font-semibold">Protected workspace</p>
              <p className="text-xs text-slate-400">
                Signed in as {user.email}
              </p>
            </div>
          </div>
        </div>

        {!canEdit && user.role === "COORDINATOR" && (
          <section className="mb-8 rounded-2xl border border-violet-300/20 bg-violet-300/[0.05] p-5">
            <h2 className="text-lg font-bold">Need upload or edit access?</h2>
            <p className="mt-1 text-sm text-slate-400">You currently have read-only access. Request edit permission from an association lead.</p>
            <button disabled={requestBusy || myRequests.some((r) => r.status === "PENDING")} onClick={() => void submitAccessRequest("EDIT")} className="mt-4 rounded-xl bg-violet-300 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">
              {myRequests.some((r) => r.status === "PENDING") ? "Request pending approval" : requestBusy ? "Submitting..." : "Request edit access"}
            </button>
            {myRequests.map((r) => <p key={r.id} className="mt-2 text-xs text-slate-400">{r.requested_level} request: {r.status}</p>)}
          </section>
        )}

        {/* Stats */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              label: "Stored resources",
              value: files.length,
              icon: FolderLock,
            },
            {
              label: "Recorded activities",
              value: logs.length,
              icon: Clock,
            },
            {
              label: "Access level",
              value: canEdit ? "Edit access" : "View only",
              icon: ShieldCheck,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10
                  bg-white/[0.03] p-5"
              >
                <Icon className="mb-4 text-cyan-300" size={23} />
                <p className="text-2xl font-bold">{item.value}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {item.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Upload */}
        {canEdit && <section className="mb-10 rounded-3xl border
          border-cyan-300/20 bg-gradient-to-br
          from-cyan-300/[0.07] to-transparent p-6 md:p-8">

          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-cyan-300/10 p-3">
              <Upload className="text-cyan-300" />
            </div>

            <div>
              <h2 className="text-xl font-bold">
                Upload resource
              </h2>
              <p className="text-xs text-slate-400">
                Add a PDF to the restricted CSESA resource vault.
              </p>
            </div>
          </div>

          <form onSubmit={handleUpload}
            className="grid grid-cols-1 gap-4 md:grid-cols-2">

            <input
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Resource title"
              className="rounded-xl border border-white/10
                bg-[#0b1320] px-4 py-3 outline-none
                focus:border-cyan-300"
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-white/10
                bg-[#0b1320] px-4 py-3 outline-none"
            >
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <textarea
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description (optional)"
              rows={3}
              className="rounded-xl border border-white/10
                bg-[#0b1320] px-4 py-3 outline-none
                focus:border-cyan-300 md:col-span-2"
            />

            <input
              required
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) =>
                setSelectedFile(e.target.files?.[0] || null)
              }
              className="rounded-xl border border-dashed
                border-white/20 bg-[#0b1320] p-3 text-sm
                text-slate-400 md:col-span-2"
            />

            <p className="text-xs text-slate-500 md:col-span-2">
              PDF only • Maximum 20 MB
            </p>

            <button
              disabled={busy}
              className="flex items-center justify-center gap-2
                rounded-xl bg-cyan-300 px-5 py-3 font-bold
                text-slate-950 transition hover:bg-cyan-200
                disabled:opacity-50 md:col-span-2"
            >
              <Upload size={17} />
              {busy ? "Processing..." : "Upload to secure vault"}
            </button>
          </form>
        </section>}

        {canManage && (
          <section className="mb-10 rounded-3xl border border-violet-300/20 bg-violet-300/[0.04] p-6 md:p-8">
            <div className="mb-5">
              <h2 className="text-xl font-bold">Vault access management</h2>
              <p className="mt-1 text-sm text-slate-400">As an association lead, decide who can view resources and who can upload or manage them.</p>
            </div>
            <div className="mb-6 space-y-3">
              <h3 className="font-semibold text-violet-200">Pending access requests</h3>
              {accessRequests.filter((r) => r.status === "PENDING").length === 0 && <p className="text-sm text-slate-500">No pending requests.</p>}
              {accessRequests.filter((r) => r.status === "PENDING").map((request) => (
                <div key={request.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="font-semibold">{request.first_name} {request.last_name} · {request.requested_level} access</p><p className="text-xs text-slate-400">{request.email} · {request.role}</p>{request.message && <p className="mt-2 text-sm text-slate-300">{request.message}</p>}</div>
                  <div className="flex gap-2"><button onClick={() => void reviewRequest(request.id, "APPROVE")} className="rounded-lg bg-emerald-300 px-3 py-2 text-xs font-bold text-slate-950">Approve</button><button onClick={() => void reviewRequest(request.id, "REJECT")} className="rounded-lg border border-red-300/30 px-3 py-2 text-xs font-bold text-red-200">Reject</button></div>
                </div>
              ))}
            </div>
            <form
              className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-violet-300/20 bg-black/20 p-4 md:grid-cols-[1fr_auto_auto_auto]"
              onSubmit={async (event) => {
                event.preventDefault();
                if (!grantEmail.trim()) return;
                setGrantBusy(true);
                try {
                  const result = await vaultService.grantAccessByEmail(grantEmail, grantView, grantEdit);
                  setMembers((old) => {
                    const updated = result.member as VaultMember;
                    return old.some((m) => m.id === updated.id)
                      ? old.map((m) => m.id === updated.id ? updated : m)
                      : [...old, updated];
                  });
                  setGrantEmail("");
                  addToast({ type: "success", title: "Access granted", message: result.message });
                } catch (error: any) {
                  addToast({ type: "error", title: "Could not grant access", message: error?.response?.data?.detail || error?.response?.data?.message || "Check the email and try again." });
                } finally {
                  setGrantBusy(false);
                }
              }}
            >
              <input
                type="email"
                required
                value={grantEmail}
                onChange={(e) => setGrantEmail(e.target.value)}
                placeholder="Enter registered CSESA email"
                className="min-w-0 rounded-xl border border-white/10 bg-[#0b1320] px-4 py-3 text-sm outline-none focus:border-violet-300"
              />
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={grantView} onChange={(e) => { setGrantView(e.target.checked); if (!e.target.checked) setGrantEdit(false); }} />
                View
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={grantEdit} disabled={!grantView} onChange={(e) => setGrantEdit(e.target.checked)} />
                Edit
              </label>
              <button disabled={grantBusy || !grantView} className="rounded-xl bg-violet-300 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">
                {grantBusy ? "Granting..." : "Grant access"}
              </button>
            </form>
            <p className="mb-5 text-xs text-slate-500">The email must belong to an existing CSESA account. This grants access immediately; it does not create a new account or send an invitation.</p>
            <div className="space-y-3">
              {members.map((member) => (
                <div key={member.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold">{member.first_name} {member.last_name}</p>
                    <p className="text-xs text-slate-400">{member.email} · {member.role}</p>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={member.can_view} disabled={permissionBusy === member.id}
                        onChange={async (e) => {
                          const can_view = e.target.checked;
                          const can_edit = can_view ? member.can_edit : false;
                          setPermissionBusy(member.id);
                          try {
                            await vaultService.updateMemberPermission(member.id, can_view, can_edit);
                            setMembers((old) => old.map((m) => m.id === member.id ? { ...m, can_view, can_edit } : m));
                            addToast({ type: "success", title: "View permission updated" });
                          } catch { addToast({ type: "error", title: "Could not update permission" }); }
                          finally { setPermissionBusy(null); }
                        }} />
                      View
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={member.can_edit} disabled={!member.can_view || permissionBusy === member.id}
                        onChange={async (e) => {
                          const can_edit = e.target.checked;
                          setPermissionBusy(member.id);
                          try {
                            await vaultService.updateMemberPermission(member.id, member.can_view, can_edit);
                            setMembers((old) => old.map((m) => m.id === member.id ? { ...m, can_edit } : m));
                            addToast({ type: "success", title: "Edit permission updated" });
                          } catch { addToast({ type: "error", title: "Could not update permission" }); }
                          finally { setPermissionBusy(null); }
                        }} />
                      Upload / edit / delete
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Resource list */}
        <section className="mb-12">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">
                Resource library
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Only members explicitly authorized by association leads can view these files.
              </p>
            </div>

            <button
              onClick={() => void loadVault()}
              disabled={busy}
              className="rounded-xl border border-white/10 p-3
                hover:bg-white/10"
              aria-label="Refresh resources"
            >
              <RefreshCw
                size={18}
                className={busy ? "animate-spin" : ""}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2
            xl:grid-cols-3">

            {files.map((file) => (
              <article
                key={file.id}
                className="rounded-2xl border border-white/10
                  bg-white/[0.025] p-5 transition
                  hover:border-cyan-300/30"
              >
                <div className="mb-5 flex justify-between">
                  <div className="rounded-xl bg-cyan-300/10 p-3">
                    <FileText className="text-cyan-300" />
                  </div>

                  <span className="h-fit rounded-full
                    border border-cyan-300/20 px-3 py-1
                    text-[10px] font-bold text-cyan-200">
                    {file.category}
                  </span>
                </div>

                <h3 className="text-lg font-bold">
                  {file.title}
                </h3>

                <p className="mt-2 min-h-10 text-sm text-slate-400">
                  {file.description || "No description provided."}
                </p>

                <div className="my-4 text-xs text-slate-500">
                  <p>{formatSize(file.file_size)}</p>
                  <p>
                    Uploaded by {file.first_name} {file.last_name}
                  </p>
                  <p>
                    {new Date(file.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => void handleView(file)}
                    className="flex flex-1 items-center justify-center
                      gap-2 rounded-xl bg-cyan-300 px-3 py-3
                      text-sm font-bold text-slate-950
                      hover:bg-cyan-200"
                  >
                    <Eye size={16} />
                    View
                  </button>

                  {canEdit && <button
                    onClick={() => void handleDelete(file)}
                    className="rounded-xl border border-red-400/20
                      px-3 text-red-400 hover:bg-red-400/10"
                    aria-label={`Delete ${file.title}`}
                  >
                    <Trash2 size={17} />
                  </button>}
                </div>
              </article>
            ))}

            {!files.length && !busy && (
              <div className="rounded-2xl border border-dashed
                border-white/10 p-10 text-center
                text-sm text-slate-500 md:col-span-2 xl:col-span-3">
                No secure resources have been uploaded yet.
              </div>
            )}
          </div>
        </section>

        {/* Audit logs */}
        <section>
          <h2 className="mb-5 text-2xl font-bold">
            Access activity
          </h2>

          <div className="overflow-hidden rounded-2xl
            border border-white/10">

            {logs.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">
                No activity recorded yet.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-2
                    border-b border-white/5 p-4 last:border-0
                    sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {log.file_title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {log.first_name} {log.last_name} · {log.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-cyan-300/10
                      px-3 py-1 text-xs text-cyan-200">
                      {log.action}
                    </span>

                    <span className="text-xs text-slate-500">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Render the viewer outside the Vault layout so parent stacking,
          clipping, and overflow styles cannot blank the page on close. */}
      {activeFile && documentUrl && createPortal(
        <div
          className="fixed inset-0 z-[9999] overflow-y-auto bg-black/95 p-3 text-white backdrop-blur-xl md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing ${activeFile.title}`}
        >

          <div className="mx-auto max-w-5xl">
            <div className="mb-5 flex items-center
              justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">
                  {activeFile.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Confidential CSESA resource
                </p>
              </div>

              <button
                type="button"
                onClick={closeViewer}
                className="rounded-xl border border-white/10 p-3 hover:bg-white/10"
                aria-label="Close document"
              >
                <X />
              </button>
            </div>

            <SecurePdfViewer
              src={documentUrl}
              watermark={watermark}
            />

            <p className="mt-4 text-center text-xs text-slate-500">
              Authorized viewing only. Activity is recorded.
            </p>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
