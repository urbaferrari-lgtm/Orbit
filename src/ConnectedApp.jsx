import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  ChevronRight,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { api, setApiToken } from "./api.js";

const navigation = [
  { id: "Overview", icon: LayoutDashboard },
  { id: "Candidates", icon: Users },
  { id: "Job discovery", icon: BriefcaseBusiness },
  { id: "Recruiters", icon: MessageSquareText },
  { id: "Resume studio", icon: FileText },
  { id: "Campaigns", icon: Send },
  { id: "Follow-ups", icon: CalendarClock },
  { id: "Reply tracking", icon: Mail },
  { id: "Analytics", icon: Activity },
];

const emptyWorkspace = {
  candidates: [],
  jobs: [],
  recruiters: [],
  resumes: [],
  emails: [],
  followups: [],
  analytics: {},
  settings: { dailySendLimit: 50, followupIntervalDays: 7, requireEmailApproval: true },
  health: {},
};

const pageCopy = {
  Candidates: ["Manage your talent pool and track candidate readiness.", "Search candidates..."],
  "Job discovery": ["Review opportunities and match them to candidates.", "Search jobs or companies..."],
  Recruiters: ["Keep recruiter relationships and contact status organized.", "Search recruiters..."],
  "Resume studio": ["Upload, tailor, review and download candidate resumes.", "Search resumes..."],
  Campaigns: ["Draft personalized outreach and send only after approval.", "Search email history..."],
  "Follow-ups": ["Schedule and review follow-ups for sent emails.", "Search follow-ups..."],
  "Reply tracking": ["Sync Gmail replies and review matched conversations.", "Search replies..."],
  Analytics: ["Live recruiting and outreach metrics from your workspace.", "Search analytics..."],
};

function responseData(response) {
  return response.data?.data;
}

function errorText(error) {
  return error.response?.data?.error || error.message || "Something went wrong. Please try again.";
}

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "?";
}

function parseList(value) {
  return String(value || "").split(/[,;|]/).map((item) => item.trim()).filter(Boolean);
}

function formatDate(value, options = { dateStyle: "medium" }) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, options).format(date);
}

function Modal({ title, description, onClose, children, wide = false }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`candidate-modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-heading">
          <div><span className="modal-icon"><Sparkles size={17} /></span><h2>{title}</h2><p>{description}</p></div>
          <button className="icon-btn" type="button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", placeholder = "", required = false, ...props }) {
  return (
    <label className="form-field">
      <span>{label}{required && <i> *</i>}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} {...props} />
    </label>
  );
}

function TextArea({ label, value, onChange, rows = 4, required = false, placeholder = "" }) {
  return (
    <label className="form-field full-span">
      <span>{label}{required && <i> *</i>}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} required={required} placeholder={placeholder} />
    </label>
  );
}

function SelectField({ label, value, onChange, children, required = false }) {
  return (
    <label className="form-field">
      <span>{label}{required && <i> *</i>}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} required={required}>{children}</select>
    </label>
  );
}

function FormError({ children }) {
  return children ? <p className="form-error" role="alert">{children}</p> : null;
}

function StatusPill({ children }) {
  const tone = String(children).toLowerCase().replaceAll(" ", "-");
  return <span className={`status-pill status-${tone}`}>{children}</span>;
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const body = mode === "register" ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password };
      const result = responseData(await api.post(path, body));
      onAuthenticated(result);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand"><span className="brand-mark"><Sparkles size={17} /></span><strong>orbit<span>.</span></strong></div>
        <p className="eyebrow">RECRUITING WORKSPACE</p>
        <h1>{mode === "login" ? "Welcome back" : "Create your workspace account"}</h1>
        <p className="auth-copy">{mode === "login" ? "Sign in to load your candidates, jobs and outreach from the backend." : "Create an account to start saving recruiting data."}</p>
        <form onSubmit={submit}>
          {mode === "register" && <Field label="Full name" value={name} onChange={setName} placeholder="Your name" required minLength={2} />}
          <Field label="Email address" value={email} onChange={setEmail} type="email" placeholder="you@example.com" required />
          <Field label="Password" value={password} onChange={setPassword} type="password" placeholder={mode === "register" ? "At least 8 characters" : "Your password"} required minLength={mode === "register" ? 8 : 1} />
          <FormError>{error}</FormError>
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <button className="auth-switch" type="button" onClick={() => { setError(""); setMode(mode === "login" ? "register" : "login"); }}>
          {mode === "login" ? "New to Orbit? Create an account" : "Already have an account? Sign in"}
        </button>
      </section>
    </main>
  );
}

function Sidebar({ active, user, open, onNavigate, onClose, onLogout }) {
  return (
    <>
      {open && <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand-row"><span className="brand-mark"><Sparkles size={17} /></span><span className="brand-name">orbit<span>.</span></span><button className="icon-btn sidebar-close" aria-label="Close navigation" onClick={onClose}><X size={17} /></button></div>
        <div className="workspace-card"><span className="workspace-avatar">{initials(user?.name || "Orbit")[0]}</span><span className="workspace-copy"><strong>{user?.name || "My workspace"}</strong><small>Connected workspace</small></span></div>
        <nav className="side-nav" aria-label="Main navigation">
          <p className="nav-label">WORKSPACE</p>
          {navigation.slice(0, 4).map(({ id, icon: Icon }) => <button key={id} className={`nav-item ${active === id ? "nav-item-active" : ""}`} onClick={() => { onNavigate(id); onClose(); }}><Icon size={17} /><span>{id}</span></button>)}
          <p className="nav-label nav-section-label">OUTREACH</p>
          {navigation.slice(4, 8).map(({ id, icon: Icon }) => <button key={id} className={`nav-item ${active === id ? "nav-item-active" : ""}`} onClick={() => { onNavigate(id); onClose(); }}><Icon size={17} /><span>{id}</span></button>)}
          <p className="nav-label nav-section-label">REPORTING</p>
          <button className={`nav-item ${active === "Analytics" ? "nav-item-active" : ""}`} onClick={() => { onNavigate("Analytics"); onClose(); }}><Activity size={17} /><span>Analytics</span></button>
          <button className={`nav-item ${active === "Settings" ? "nav-item-active" : ""}`} onClick={() => { onNavigate("Settings"); onClose(); }}><Settings size={17} /><span>Settings</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="integration-card"><div className="integration-heading"><span className="gmail-g">G</span><span>Gmail configuration</span><span className="connected-dot" /></div><p>{user?.email || "Check Settings"}</p><button type="button" onClick={() => onNavigate("Settings")}>View status <ArrowRight size={13} /></button></div>
          <button className="profile-button" onClick={onLogout}><span className="avatar avatar-blue">{initials(user?.name)}</span><span className="profile-copy"><strong>{user?.name || "Signed in"}</strong><small>Sign out</small></span><LogOut size={15} className="muted-icon" /></button>
        </div>
      </aside>
    </>
  );
}

function PageHeader({ title, subtitle, action, onAction, secondaryAction, onSecondaryAction }) {
  return (
    <section className="page-intro">
      <div><div className="eyebrow"><span className="live-dot" /> LIVE WORKSPACE DATA</div><h1>{title}</h1><p>{subtitle}</p></div>
      <div className="page-header-actions">
        {secondaryAction && <button className="button button-secondary" onClick={onSecondaryAction}>{secondaryAction.icon}{secondaryAction.label}</button>}
        {action && <button className="button button-primary" onClick={onAction}>{action.icon || <Plus size={16} />}{action.label}</button>}
      </div>
    </section>
  );
}

function Metric({ label, value, icon: Icon, tone = "purple", note = "From your backend" }) {
  return <article className="metric-card"><div className="metric-top"><span className="metric-label">{label}</span><span className={`metric-icon metric-${tone}`}><Icon size={17} /></span></div><div className="metric-value">{value ?? 0}</div><div className="metric-bottom"><span>{note}</span></div></article>;
}

function EmptyState({ title, detail }) {
  return <div className="empty-row empty-state"><FileText size={22} /><strong>{title}</strong><span>{detail}</span></div>;
}

function TableToolbar({ count, search, onSearch, placeholder, children }) {
  return <div className="data-toolbar"><div className="data-count"><strong>Records</strong><span>{count} total</span></div><div className="data-actions"><label className="data-search"><Search size={15} /><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={placeholder} /></label>{children}</div></div>;
}

function TagList({ items = [] }) {
  return <div className="data-tags">{items.length ? items.map((item) => <span key={item}>{item}</span>) : <span className="tag-empty">Not set</span>}</div>;
}

function DataTable({ children, columns }) {
  return <div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}

function EntityForm({ kind, item, candidates, jobs, onClose, onSave }) {
  const initial = useMemo(() => {
    if (kind === "candidate") return {
      name: item?.name || "", email: item?.email || "", phone: item?.phone || "",
      skills: (item?.skills || []).join(", "), experience: item?.experience ?? "",
      location: item?.location || "", targetRoles: (item?.targetRoles || []).join(", "),
      availability: item?.availability || "Available", workAuthorization: item?.workAuthorization || "",
    };
    if (kind === "job") return {
      title: item?.title || "", company: item?.company || "", location: item?.location || "",
      jobType: item?.jobType || "C2C", c2cStatus: item?.c2cStatus ?? true,
      description: item?.description || "", requiredSkills: (item?.requiredSkills || []).join(", "),
      sourceUrl: item?.sourceUrl || "",
    };
    return {
      name: item?.name || "", email: item?.email || "", company: item?.company || "",
      linkedinUrl: item?.linkedinUrl || "", jobId: item?.jobId || "",
      candidateId: item?.candidateId || "", contactStatus: item?.contactStatus || "New",
    };
  }, [kind, item]);
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const title = kind === "candidate" ? "candidate" : kind === "job" ? "opportunity" : "recruiter";
  const label = `${item ? "Update" : "Add"} ${title}`;
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function analyzeJob() {
    if (form.description.trim().length < 20) {
      setError("Add at least 20 characters of job description before using AI analysis.");
      return;
    }
    setError("");
    setAnalyzing(true);
    try {
      const analysis = responseData(await api.post("/ai/analyze", { jobDescription: form.description, candidateSkills: [] }));
      setForm((current) => ({
        ...current,
        title: current.title || analysis.role || "",
        requiredSkills: (analysis.skills || []).join(", "),
        jobType: analysis.c2c === false ? "Full-time" : current.jobType,
        c2cStatus: analysis.c2c === null ? current.c2cStatus : analysis.c2c,
      }));
      if (analysis.configured === false) setError(analysis.explanation);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setAnalyzing(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    let payload;
    if (kind === "candidate") {
      payload = {
        name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(),
        skills: parseList(form.skills), experience: form.experience === "" ? undefined : Number(form.experience),
        location: form.location.trim(), targetRoles: parseList(form.targetRoles),
        availability: form.availability, workAuthorization: form.workAuthorization.trim(),
      };
    } else if (kind === "job") {
      payload = {
        title: form.title.trim(), company: form.company.trim(), location: form.location.trim(),
        jobType: form.jobType, c2cStatus: Boolean(form.c2cStatus), description: form.description.trim(),
        requiredSkills: parseList(form.requiredSkills), sourceUrl: form.sourceUrl.trim(),
      };
    } else {
      payload = {
        name: form.name.trim(), email: form.email.trim(), company: form.company.trim(),
        linkedinUrl: form.linkedinUrl.trim(), jobId: form.jobId, candidateId: form.candidateId,
        contactStatus: form.contactStatus,
      };
    }
    Object.keys(payload).forEach((key) => { if (payload[key] === "" || payload[key] === undefined) delete payload[key]; });
    try {
      await onSave(kind, item?._id, payload);
      onClose();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={label} description="Fields are saved to your authenticated Orbit workspace." onClose={onClose} wide>
      <form className="work-form" onSubmit={submit}>
        {kind === "candidate" && <>
          <Field label="Full name" value={form.name} onChange={(value) => update("name", value)} required placeholder="e.g. Jamie Parker" />
          <Field label="Email" value={form.email} onChange={(value) => update("email", value)} type="email" required placeholder="jamie@example.com" />
          <Field label="Phone" value={form.phone} onChange={(value) => update("phone", value)} placeholder="+1 555 0100" />
          <Field label="Location" value={form.location} onChange={(value) => update("location", value)} placeholder="Austin, TX" />
          <Field label="Skills" value={form.skills} onChange={(value) => update("skills", value)} placeholder="React, TypeScript, Node.js" />
          <Field label="Experience (years)" value={form.experience} onChange={(value) => update("experience", value)} type="number" min="0" step="0.5" />
          <Field label="Target roles" value={form.targetRoles} onChange={(value) => update("targetRoles", value)} placeholder="Frontend Engineer, React Developer" />
          <Field label="Work authorization" value={form.workAuthorization} onChange={(value) => update("workAuthorization", value)} placeholder="US Work Authorized" />
          <SelectField label="Availability" value={form.availability} onChange={(value) => update("availability", value)}><option>Available</option><option>In process</option><option>Unavailable</option></SelectField>
          <p className="form-hint full-span">Separate multiple skills and roles with commas, semicolons or |. They are stored as arrays for matching.</p>
        </>}
        {kind === "job" && <>
          <Field label="Job title" value={form.title} onChange={(value) => update("title", value)} required placeholder="Senior React Developer" />
          <Field label="Company" value={form.company} onChange={(value) => update("company", value)} required placeholder="Northstar Labs" />
          <Field label="Location" value={form.location} onChange={(value) => update("location", value)} placeholder="Remote / Austin, TX" />
          <SelectField label="Job type" value={form.jobType} onChange={(value) => { update("jobType", value); update("c2cStatus", value === "C2C"); }}><option>C2C</option><option>Contract</option><option>Full-time</option></SelectField>
          <Field label="Required skills" value={form.requiredSkills} onChange={(value) => update("requiredSkills", value)} placeholder="React, TypeScript, Node.js" />
          <Field label="Source URL" value={form.sourceUrl} onChange={(value) => update("sourceUrl", value)} type="url" placeholder="https://..." />
          <TextArea label="Job description" value={form.description} onChange={(value) => update("description", value)} required placeholder="Paste the role details here (20+ characters for AI analysis)." />
          <label className="check-field full-span"><input type="checkbox" checked={Boolean(form.c2cStatus)} onChange={(event) => update("c2cStatus", event.target.checked)} /><span>Client-to-client (C2C) role</span></label>
          <div className="full-span"><button className="button button-secondary" type="button" onClick={analyzeJob} disabled={analyzing}><Wand2 size={15} />{analyzing ? "Analyzing..." : "Analyze description with AI"}</button></div>
        </>}
        {kind === "recruiter" && <>
          <Field label="Recruiter name" value={form.name} onChange={(value) => update("name", value)} required placeholder="Sarah Chen" />
          <Field label="Email" value={form.email} onChange={(value) => update("email", value)} type="email" required placeholder="sarah@example.com" />
          <Field label="Company" value={form.company} onChange={(value) => update("company", value)} placeholder="Northstar Labs" />
          <Field label="LinkedIn URL" value={form.linkedinUrl} onChange={(value) => update("linkedinUrl", value)} type="url" placeholder="https://www.linkedin.com/in/..." />
          <SelectField label="Linked job" value={form.jobId} onChange={(value) => update("jobId", value)}><option value="">No job linked</option>{jobs.map((job) => <option key={job._id} value={job._id}>{job.title} · {job.company}</option>)}</SelectField>
          <SelectField label="Candidate" value={form.candidateId} onChange={(value) => update("candidateId", value)}><option value="">No candidate linked</option>{candidates.map((candidate) => <option key={candidate._id} value={candidate._id}>{candidate.name}</option>)}</SelectField>
          <SelectField label="Contact status" value={form.contactStatus} onChange={(value) => update("contactStatus", value)}><option>New</option><option>Contacted</option><option>Replied</option><option>Closed</option></SelectField>
        </>}
        <FormError>{error}</FormError>
        <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? "Saving..." : label}</button></div>
      </form>
    </Modal>
  );
}

function parseCsv(text) {
  text = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"' && quoted && text[index + 1] === '"') {
      cell += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  if (quoted) throw new Error("CSV contains an unclosed quote.");
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  if (rows.length < 2) throw new Error("Add a header row and at least one job.");
  const headers = rows.shift().map((header) => header.trim().toLowerCase().replace(/[\s_-]+/g, ""));
  return rows.map((cells, rowIndex) => {
    const record = Object.fromEntries(headers.map((header, index) => [header, cells[index] || ""]));
    const title = record.title || record.jobtitle;
    const company = record.company || record.companyname;
    if (!title || !company) throw new Error(`CSV row ${rowIndex + 2} needs title and company.`);
    const rawC2c = record.c2cstatus?.toLowerCase();
    const c2cStatus = rawC2c ? ["true", "yes", "1"].includes(rawC2c) : undefined;
    const requestedType = ["C2C", "Full-time", "Contract"].find((type) => type.toLowerCase() === record.jobtype?.toLowerCase())
      || (c2cStatus === false ? "Full-time" : "C2C");
    return {
      title,
      company,
      location: record.location || undefined,
      description: record.description || undefined,
      jobType: requestedType,
      c2cStatus: c2cStatus ?? requestedType === "C2C",
      requiredSkills: parseList(record.requiredskills || record.skills),
      sourceUrl: record.sourceurl || undefined,
    };
  });
}

function ImportJobsModal({ onClose, onImport }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (!file) {
      setError("Choose a CSV file first.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const jobs = parseCsv(await file.text());
      if (jobs.length > 100) throw new Error("Import up to 100 jobs at a time.");
      const result = await onImport(jobs);
      if (result.failed.length) {
        setSummary(result);
      } else {
        onClose();
      }
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }
  return <Modal title="Import opportunities" description="Upload a CSV and each valid row will be saved as a job in your workspace." onClose={onClose}>
    <form className="work-form one-column" onSubmit={submit}>
      <label className="form-field"><span>CSV file *</span><input type="file" accept=".csv,text/csv" onChange={(event) => setFile(event.target.files?.[0] || null)} required /></label>
      <p className="form-hint">Required columns: <code>title, company</code>. Optional: location, description, jobType, c2cStatus, requiredSkills, sourceUrl. Separate skills with semicolons.</p>
      {summary && <div className="inline-notice import-summary"><strong>Imported {summary.created} of {summary.total} jobs.</strong><span>Successful rows are already saved; upload only failed rows again.</span><ul>{summary.failed.map((item) => <li key={item.row}>Row {item.row}: {item.message}</li>)}</ul><button type="button" className="button button-secondary button-small" onClick={onClose}>Close</button></div>}
      <FormError>{error}</FormError>
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy || Boolean(summary)}>{busy ? "Importing..." : summary ? "Import completed" : "Import CSV"}</button></div>
    </form>
  </Modal>;
}

function ResumeUploadModal({ candidates, onClose, onUpload }) {
  const [candidateId, setCandidateId] = useState(candidates[0]?._id || "");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (!candidateId || !file) {
      setError("Select a candidate and a PDF or DOCX resume.");
      return;
    }
    const body = new FormData();
    body.append("candidateId", candidateId);
    body.append("resume", file);
    setBusy(true);
    setError("");
    try {
      await onUpload(body);
      onClose();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }
  return <Modal title="Upload a resume" description="Upload a readable PDF or DOCX file (maximum 10 MB)." onClose={onClose}>
    <form className="work-form one-column" onSubmit={submit}>
      <SelectField label="Candidate" value={candidateId} onChange={setCandidateId} required><option value="">Choose candidate</option>{candidates.map((candidate) => <option key={candidate._id} value={candidate._id}>{candidate.name} · {(candidate.targetRoles || [])[0] || "Candidate"}</option>)}</SelectField>
      <label className="form-field"><span>Resume file *</span><input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setFile(event.target.files?.[0] || null)} required /></label>
      <FormError>{error}</FormError>
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy || !candidates.length}><Upload size={15} />{busy ? "Uploading..." : "Upload resume"}</button></div>
    </form>
  </Modal>;
}

function ResumeCustomizeModal({ resume, jobs, onClose, onCustomize, onGenerate, onDownload }) {
  const [jobId, setJobId] = useState(jobs[0]?._id || "");
  const [description, setDescription] = useState(resume.jobDescription || jobs[0]?.description || "");
  const [generated, setGenerated] = useState(resume.generatedContent || null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [downloadReady, setDownloadReady] = useState(resume.hasCustomizedFile);
  function chooseJob(id) {
    setJobId(id);
    const job = jobs.find((item) => item._id === id);
    if (job?.description) setDescription(job.description);
  }
  async function customize() {
    setError("");
    setBusy("customize");
    try {
      const result = await onCustomize(resume._id || resume.id, description);
      setGenerated(result);
      setDownloadReady(false);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy("");
    }
  }
  async function generate() {
    setError("");
    setBusy("generate");
    try {
      await onGenerate(resume._id || resume.id);
      setDownloadReady(true);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy("");
    }
  }
  return <Modal title={`Tailor resume · ${resume.candidateName || "Candidate"}`} description="AI output is a draft. Review every claim before using the generated PDF." onClose={onClose} wide>
    <div className="work-form one-column">
      {jobs.length > 0 && <SelectField label="Use a saved job description" value={jobId} onChange={chooseJob}><option value="">Choose a job or paste below</option>{jobs.map((job) => <option key={job._id} value={job._id}>{job.title} · {job.company}</option>)}</SelectField>}
      <TextArea label="Job description" value={description} onChange={setDescription} required rows={6} placeholder="Paste at least 20 characters of job description." />
      <FormError>{error}</FormError>
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={customize} disabled={Boolean(busy)}><Wand2 size={15} />{busy === "customize" ? "Tailoring..." : "Customize with AI"}</button>{generated && <button type="button" className="button button-primary" onClick={generate} disabled={Boolean(busy)}>{busy === "generate" ? "Generating..." : "Generate reviewed PDF"}</button>}{downloadReady && <button type="button" className="button button-secondary" onClick={() => onDownload(resume._id || resume.id)}><Download size={15} />Download PDF</button>}</div>
      {generated && <div className="ai-result"><strong>Draft summary</strong><p>{generated.professionalSummary || "No summary returned."}</p><strong>Relevant skills</strong><TagList items={generated.relevantSkills || []} /><strong>Experience highlights</strong><ul>{(generated.experienceHighlights || []).map((highlight) => <li key={highlight}>{highlight}</li>)}</ul><p className="form-hint">Human review required. Only resume-supported skills are included.</p></div>}
    </div>
  </Modal>;
}

function OutreachModal({ candidates, recruiters, jobs, onClose, onPersonalize, onSend }) {
  const [candidateId, setCandidateId] = useState(candidates[0]?._id || "");
  const [recruiterId, setRecruiterId] = useState(recruiters[0]?._id || "");
  const [jobId, setJobId] = useState("");
  const [recipient, setRecipient] = useState(recruiters[0]?.email || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  function selectRecruiter(id) {
    const recruiter = recruiters.find((item) => item._id === id);
    setRecruiterId(id);
    if (recruiter?.email) setRecipient(recruiter.email);
    if (recruiter?.jobId) setJobId(recruiter.jobId);
    if (recruiter?.candidateId) setCandidateId(recruiter.candidateId);
  }
  async function draft() {
    const candidate = candidates.find((item) => item._id === candidateId);
    const recruiter = recruiters.find((item) => item._id === recruiterId);
    const job = jobs.find((item) => item._id === jobId);
    if (!candidate || !recruiter || !job) {
      setError("Select a candidate, recruiter and job before asking AI to draft.");
      return;
    }
    setBusy("draft");
    setError("");
    try {
      const result = await onPersonalize({
        candidateName: candidate.name,
        recruiterName: recruiter.name,
        jobTitle: job.title,
        jobDescription: job.description || `${job.title} at ${job.company}. Required skills: ${(job.requiredSkills || []).join(", ")}.`,
      });
      setSubject(result.subject);
      setMessage(result.body);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy("");
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (!approved) {
      setError("Check the approval box before sending.");
      return;
    }
    setBusy("send");
    setError("");
    try {
      await onSend({ recipient, subject, message, candidateId, recruiterId, approved: true });
      onClose();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy("");
    }
  }
  return <Modal title="Compose recruiter outreach" description="AI can draft a message, but review and approve it before sending." onClose={onClose} wide>
    <form className="work-form" onSubmit={submit}>
      <SelectField label="Candidate" value={candidateId} onChange={setCandidateId} required><option value="">Choose candidate</option>{candidates.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</SelectField>
      <SelectField label="Recruiter" value={recruiterId} onChange={selectRecruiter} required><option value="">Choose recruiter</option>{recruiters.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.company || item.email}</option>)}</SelectField>
      <SelectField label="Job" value={jobId} onChange={setJobId} required><option value="">Choose job</option>{jobs.map((item) => <option key={item._id} value={item._id}>{item.title} · {item.company}</option>)}</SelectField>
      <Field label="Recipient email" value={recipient} onChange={setRecipient} type="email" required />
      <div className="form-inline-action"><button type="button" className="button button-secondary" onClick={draft} disabled={Boolean(busy)}><Wand2 size={15} />{busy === "draft" ? "Drafting..." : "Draft with AI"}</button></div>
      <Field label="Subject" value={subject} onChange={setSubject} required placeholder="Personalized subject" />
      <TextArea label="Message" value={message} onChange={setMessage} required rows={7} placeholder="Write or generate a message. Review it carefully." />
      <label className="check-field full-span"><input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} /><span>I reviewed and approve this email to be sent.</span></label>
      <FormError>{error}</FormError>
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={Boolean(busy)}><Send size={15} />{busy === "send" ? "Sending..." : "Send approved email"}</button></div>
    </form>
  </Modal>;
}

function FollowupScheduleModal({ emails, onClose, onSchedule }) {
  const eligible = emails.filter((email) => email.status === "Sent" && !email.replied);
  const [emailHistoryId, setEmailHistoryId] = useState(eligible[0]?._id || "");
  const [scheduledAt, setScheduledAt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (!emailHistoryId) {
      setError("There are no unreplied sent emails to schedule.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSchedule({ emailHistoryId, ...(scheduledAt ? { scheduledAt: new Date(scheduledAt).toISOString() } : {}) });
      onClose();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }
  return <Modal title="Schedule a follow-up" description="Only sent emails without a reply can be scheduled. Leave date empty to use your configured interval." onClose={onClose}>
    <form className="work-form one-column" onSubmit={submit}>
      <SelectField label="Sent email" value={emailHistoryId} onChange={setEmailHistoryId} required><option value="">Choose a sent email</option>{eligible.map((email) => <option key={email._id} value={email._id}>{email.recipient} · {email.subject}</option>)}</SelectField>
      <Field label="Optional schedule date and time" type="datetime-local" value={scheduledAt} onChange={setScheduledAt} />
      {!eligible.length && <p className="form-hint">Send an email first, then schedule its follow-up here.</p>}
      <FormError>{error}</FormError>
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy || !eligible.length}>{busy ? "Scheduling..." : "Schedule follow-up"}</button></div>
    </form>
  </Modal>;
}

function FollowupPreviewModal({ followup, preview, onClose, onSend }) {
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const due = new Date(followup.scheduledAt) <= new Date();
  async function submit(event) {
    event.preventDefault();
    if (!approved) {
      setError("Review the message and confirm approval before sending.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSend(followup._id);
      onClose();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }
  return <Modal title="Review follow-up" description={`To ${preview.recipient} · ${preview.subject}`} onClose={onClose} wide>
    <form className="work-form one-column" onSubmit={submit}>
      <div className="message-preview">{preview.message}</div>
      {!due && <p className="form-hint">This follow-up is scheduled for {formatDate(followup.scheduledAt, { dateStyle: "medium", timeStyle: "short" })}. It cannot be sent before its scheduled time.</p>}
      <label className="check-field"><input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} /><span>I reviewed and approve this follow-up email.</span></label>
      <FormError>{error}</FormError>
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Close</button><button className="button button-primary" disabled={busy || !due || !approved}>{busy ? "Sending..." : due ? "Send follow-up now" : "Not due yet"}</button></div>
    </form>
  </Modal>;
}

function SettingsPage({ settings, health, onSave, onConnectGmail }) {
  const [form, setForm] = useState(settings);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => setForm(settings), [settings]);
  function update(key, value) {
    setSaved(false);
    setForm((current) => ({ ...current, [key]: value }));
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave({
        dailySendLimit: Number(form.dailySendLimit),
        followupIntervalDays: Number(form.followupIntervalDays),
        requireEmailApproval: Boolean(form.requireEmailApproval),
      });
      setSaved(true);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  }
  return <>
    <PageHeader title="Settings" subtitle="Manage workspace defaults and check live integrations." />
    <section className="panel settings-panel connected-settings">
      <div className="settings-title"><div><h2>Backend integrations</h2><p>These indicators verify configuration presence, not successful delivery.</p></div></div>
      <div className="integration-status-grid">
        <div><span className={`integration-status-dot ${health.database === "connected" ? "" : "status-off"}`} /><span><strong>MongoDB</strong><small>{health.database || "Unknown"}</small></span></div>
        <div><span className={`integration-status-dot ${health.groqConfigured ? "" : "status-off"}`} /><span><strong>Groq AI</strong><small>{health.groqConfigured ? "Configured" : "Not configured"}</small></span></div>
        <div><span className={`integration-status-dot ${health.gmailOAuthConfigured ? "" : "status-off"}`} /><span><strong>Gmail OAuth</strong><small>{health.gmailOAuthConfigured ? "Configured" : "Needs setup"}</small></span></div>
        <div><span className={`integration-status-dot ${health.smtpConfigured ? "" : "status-off"}`} /><span><strong>Email sending</strong><small>{health.smtpConfigured ? "Credentials present; send still needs testing" : "Needs setup"}</small></span></div>
      </div>
      <button className="button button-secondary" type="button" onClick={onConnectGmail}><Mail size={15} />Start Gmail authorization</button>
      <p className="form-hint">After consent, add the returned refresh token to backend/.env and restart the backend. Never paste OAuth tokens into chat.</p>
      <div className="settings-divider" />
      <div className="settings-title"><div><h2>Outreach preferences</h2><p>Set guardrails applied to send and follow-up workflows.</p></div></div>
      <form className="work-form settings-form" onSubmit={submit}>
        <Field label="Daily send limit" type="number" min="1" value={form.dailySendLimit ?? 50} onChange={(value) => update("dailySendLimit", value)} required />
        <Field label="Follow-up interval (days)" type="number" min="1" value={form.followupIntervalDays ?? 7} onChange={(value) => update("followupIntervalDays", value)} required />
        <label className="check-field full-span"><input type="checkbox" checked={Boolean(form.requireEmailApproval)} onChange={(event) => update("requireEmailApproval", event.target.checked)} /><span>Require explicit approval before email sending</span></label>
        <FormError>{error}</FormError>
        <div className="full-span"><button className="button button-primary" disabled={busy}>{busy ? "Saving..." : saved ? "Saved" : "Save preferences"}</button></div>
      </form>
    </section>
  </>;
}

export default function ConnectedApp() {
  const [token, setToken] = useState(() => localStorage.getItem("orbit_token") || "");
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("orbit_user") || "null"); } catch { return null; }
  });
  const [workspace, setWorkspace] = useState(emptyWorkspace);
  const [active, setActive] = useState("Overview");
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("orbit_token")));
  const [busy, setBusy] = useState("");
  const [pageError, setPageError] = useState("");
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [matches, setMatches] = useState(null);
  const [syncResult, setSyncResult] = useState(null);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => setToast(""), 3800);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem("orbit_token");
    localStorage.removeItem("orbit_user");
    setApiToken(null);
    setToken("");
    setUser(null);
    setWorkspace(emptyWorkspace);
  }, []);

  const loadWorkspace = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setPageError("");
    try {
      const [
        candidatesResponse, jobsResponse, recruitersResponse, resumesResponse,
        emailsResponse, followupsResponse, analyticsResponse, settingsResponse, healthResponse,
      ] = await Promise.all([
        api.get("/candidates?limit=100"),
        api.get("/jobs?limit=100"),
        api.get("/recruiters?limit=100"),
        api.get("/resume"),
        api.get("/emails/history"),
        api.get("/followups"),
        api.get("/analytics/dashboard"),
        api.get("/settings"),
        api.get("/health"),
      ]);
      setWorkspace({
        candidates: responseData(candidatesResponse) || [],
        jobs: responseData(jobsResponse) || [],
        recruiters: responseData(recruitersResponse) || [],
        resumes: responseData(resumesResponse) || [],
        emails: responseData(emailsResponse) || [],
        followups: responseData(followupsResponse) || [],
        analytics: responseData(analyticsResponse) || {},
        settings: responseData(settingsResponse) || emptyWorkspace.settings,
        health: healthResponse.data || {},
      });
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        clearSession();
        setPageError("Your session expired. Sign in again.");
      } else {
        setPageError(errorText(requestError));
      }
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    setApiToken(token);
    void loadWorkspace();
  }, [token, loadWorkspace]);

  function acceptSession(result) {
    localStorage.setItem("orbit_token", result.token);
    localStorage.setItem("orbit_user", JSON.stringify(result.user));
    setApiToken(result.token);
    setToken(result.token);
    setUser(result.user);
    setPageError("");
  }

  async function perform(label, action, successMessage) {
    setBusy(label);
    try {
      const result = await action();
      await loadWorkspace(false);
      if (successMessage) showToast(successMessage);
      return result;
    } finally {
      setBusy("");
    }
  }

  async function saveEntity(kind, id, payload) {
    const collection = kind === "candidate" ? "candidates" : kind === "job" ? "jobs" : "recruiters";
    await perform(`save-${kind}`, () => id ? api.put(`/${collection}/${id}`, payload) : api.post(`/${collection}`, payload), `${kind === "job" ? "Opportunity" : kind.charAt(0).toUpperCase() + kind.slice(1)} saved.`);
  }

  async function removeEntity(collection, item) {
    const title = item.name || item.title || item.email;
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await perform("delete", () => api.delete(`/${collection}/${item._id}`), "Record deleted.");
    } catch (requestError) {
      showToast(errorText(requestError));
    }
  }

  async function importJobs(jobs) {
    const results = await Promise.allSettled(jobs.map((job) => api.post("/jobs", job)));
    const created = results.filter((result) => result.status === "fulfilled").length;
    await loadWorkspace(false);
    const failed = results.flatMap((result, index) => result.status === "rejected"
      ? [{ row: index + 2, message: errorText(result.reason) }]
      : []);
    if (!failed.length) showToast(`Imported ${created} opportunities.`);
    return { created, total: jobs.length, failed };
  }

  async function uploadResume(formData) {
    await perform("upload-resume", () => api.post("/resume/upload", formData), "Resume uploaded and text extracted.");
  }

  async function downloadResume(id, original = false) {
    try {
      setBusy("download-resume");
      const response = await api.get(`/resume/${original ? "original" : "download"}/${id}`, { responseType: "blob" });
      const objectUrl = window.URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `orbit-resume-${id}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(objectUrl);
    } catch (requestError) {
      showToast(errorText(requestError));
    } finally {
      setBusy("");
    }
  }

  async function findMatches(path, title) {
    try {
      setBusy("matching");
      const result = responseData(await api.get(path));
      setMatches({ title, items: result || [] });
    } catch (requestError) {
      showToast(errorText(requestError));
    } finally {
      setBusy("");
    }
  }

  async function syncInbox() {
    try {
      const result = await perform("sync-inbox", () => api.post("/emails/gmail/sync"), "Inbox sync complete.");
      setSyncResult(responseData(result));
    } catch (requestError) {
      showToast(errorText(requestError));
    }
  }

  async function openFollowupPreview(followup) {
    try {
      setBusy("followup-preview");
      const preview = responseData(await api.post(`/followups/${followup._id}/preview`));
      setModal({ type: "followup-preview", followup, preview });
    } catch (requestError) {
      showToast(errorText(requestError));
    } finally {
      setBusy("");
    }
  }

  async function connectGmail() {
    try {
      setBusy("gmail-auth");
      const result = responseData(await api.get("/emails/gmail/auth-url"));
      window.open(result.url, "_blank", "noopener,noreferrer");
      showToast("Complete Google consent in the new tab, then follow the local refresh-token setup.");
    } catch (requestError) {
      showToast(errorText(requestError));
    } finally {
      setBusy("");
    }
  }

  function filtered(items, predicate) {
    const query = search.trim().toLowerCase();
    return query ? items.filter((item) => predicate(item).toLowerCase().includes(query)) : items;
  }

  function renderCandidates() {
    const items = filtered(workspace.candidates, (candidate) => `${candidate.name} ${candidate.email} ${candidate.location || ""} ${(candidate.skills || []).join(" ")} ${(candidate.targetRoles || []).join(" ")}`);
    return <>
      <PageHeader title="Candidates" subtitle={pageCopy.Candidates[0]} action={{ label: "Add candidate" }} onAction={() => setModal({ type: "entity", kind: "candidate" })} />
      <section className="panel data-panel">
        <TableToolbar count={items.length} search={search} onSearch={setSearch} placeholder={pageCopy.Candidates[1]} />
        <DataTable columns={["CANDIDATE", "SKILLS", "EXPERIENCE", "LOCATION", "AVAILABILITY", "ACTIONS"]}>
          {items.map((candidate) => <tr key={candidate._id}>
            <td><div className="data-primary"><span className="avatar avatar-lavender">{initials(candidate.name)}</span><span><strong>{candidate.name}</strong><small>{(candidate.targetRoles || []).join(" · ") || candidate.email}</small></span></div></td>
            <td><TagList items={candidate.skills || []} /></td><td className="data-metric">{candidate.experience ? `${candidate.experience} yrs` : "—"}</td><td className="data-metric">{candidate.location || "—"}</td><td><StatusPill>{candidate.availability || "Available"}</StatusPill></td>
            <td><div className="row-actions"><button className="button button-secondary button-small" onClick={() => findMatches(`/matching/candidates/${candidate._id}/jobs`, `Jobs matched to ${candidate.name}`)} disabled={busy === "matching"}>Match jobs</button><button className="row-more" title="Edit candidate" onClick={() => setModal({ type: "entity", kind: "candidate", item: candidate })}>Edit</button><button className="row-more danger-action" title="Delete candidate" onClick={() => removeEntity("candidates", candidate)}><Trash2 size={15} /></button></div></td>
          </tr>)}
          {!items.length && <tr><td colSpan={6}><EmptyState title="No candidates yet" detail="Add a candidate and include skills to enable job matching." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  function renderJobs() {
    const items = filtered(workspace.jobs, (job) => `${job.title} ${job.company} ${job.location || ""} ${(job.requiredSkills || []).join(" ")}`);
    return <>
      <PageHeader title="Job discovery" subtitle={pageCopy["Job discovery"][0]} action={{ label: "Add opportunity" }} onAction={() => setModal({ type: "entity", kind: "job" })} secondaryAction={{ label: "Import CSV", icon: <Upload size={15} /> }} onSecondaryAction={() => setModal({ type: "import-jobs" })} />
      <section className="panel data-panel">
        <TableToolbar count={items.length} search={search} onSearch={setSearch} placeholder={pageCopy["Job discovery"][1]} />
        <DataTable columns={["OPPORTUNITY", "LOCATION", "TYPE", "REQUIRED SKILLS", "C2C", "ACTIONS"]}>
          {items.map((job) => <tr key={job._id}>
            <td><div className="data-primary"><span className="company-logo">{job.company?.[0] || "J"}</span><span><strong>{job.title}</strong><small>{job.company} · {job.sourceUrl ? <a href={job.sourceUrl} target="_blank" rel="noreferrer">Source</a> : "No source URL"}</small></span></div></td>
            <td className="data-metric">{job.location || "—"}</td><td><StatusPill>{job.jobType || "C2C"}</StatusPill></td><td><TagList items={job.requiredSkills || []} /></td><td className="data-metric">{job.c2cStatus ? "Yes" : "No"}</td>
            <td><div className="row-actions"><button className="button button-secondary button-small" onClick={() => findMatches(`/matching/jobs/${job._id}/candidates`, `Candidates matched to ${job.title}`)} disabled={busy === "matching"}>Find candidates</button><button className="row-more" title="Edit opportunity" onClick={() => setModal({ type: "entity", kind: "job", item: job })}>Edit</button><button className="row-more danger-action" title="Delete opportunity" onClick={() => removeEntity("jobs", job)}><Trash2 size={15} /></button></div></td>
          </tr>)}
          {!items.length && <tr><td colSpan={6}><EmptyState title="No opportunities yet" detail="Add a job or import a CSV to start matching candidates." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  function renderRecruiters() {
    const items = filtered(workspace.recruiters, (recruiter) => `${recruiter.name} ${recruiter.email} ${recruiter.company || ""} ${recruiter.contactStatus || ""}`);
    return <>
      <PageHeader title="Recruiters" subtitle={pageCopy.Recruiters[0]} action={{ label: "Add recruiter" }} onAction={() => setModal({ type: "entity", kind: "recruiter" })} />
      <section className="panel data-panel">
        <TableToolbar count={items.length} search={search} onSearch={setSearch} placeholder={pageCopy.Recruiters[1]} />
        <DataTable columns={["RECRUITER", "COMPANY", "EMAIL", "LINKEDIN", "STATUS", "ACTIONS"]}>
          {items.map((recruiter) => <tr key={recruiter._id}>
            <td><div className="data-primary"><span className="avatar avatar-blue">{initials(recruiter.name)}</span><span><strong>{recruiter.name}</strong><small>Added {formatDate(recruiter.createdAt)}</small></span></div></td>
            <td className="data-metric">{recruiter.company || "—"}</td><td className="data-metric">{recruiter.email}</td><td className="data-metric">{recruiter.linkedinUrl ? <a href={recruiter.linkedinUrl} target="_blank" rel="noreferrer">Open profile</a> : "—"}</td>
            <td><StatusPill>{recruiter.contactStatus || "New"}</StatusPill></td><td><div className="row-actions"><button className="row-more" title="Edit recruiter" onClick={() => setModal({ type: "entity", kind: "recruiter", item: recruiter })}>Edit</button><button className="row-more danger-action" title="Delete recruiter" onClick={() => removeEntity("recruiters", recruiter)}><Trash2 size={15} /></button></div></td>
          </tr>)}
          {!items.length && <tr><td colSpan={6}><EmptyState title="No recruiters yet" detail="Add recruiter name, email, company and contact status." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  function renderResumes() {
    const items = filtered(workspace.resumes, (resume) => `${resume.candidateName} ${resume.jobDescription || ""}`);
    return <>
      <PageHeader title="Resume studio" subtitle={pageCopy["Resume studio"][0]} action={{ label: "Upload resume" }} onAction={() => setModal({ type: "upload-resume" })} />
      {!workspace.candidates.length && <div className="inline-notice">Add a candidate before uploading a resume.</div>}
      <section className="panel data-panel">
        <TableToolbar count={items.length} search={search} onSearch={setSearch} placeholder={pageCopy["Resume studio"][1]} />
        <DataTable columns={["RESUME / CANDIDATE", "UPLOADED", "TAILORING STATUS", "ACTIONS"]}>
          {items.map((resume) => <tr key={resume.id}>
            <td><div className="data-primary"><span className="avatar avatar-lavender"><FileText size={15} /></span><span><strong>{resume.candidateName}</strong><small>{resume.jobDescription ? `${resume.jobDescription.slice(0, 80)}${resume.jobDescription.length > 80 ? "…" : ""}` : "Original resume uploaded"}</small></span></div></td>
            <td className="data-metric">{formatDate(resume.createdAt)}</td><td><StatusPill>{resume.hasCustomizedFile ? "PDF ready" : resume.hasCustomization ? "Draft ready" : "Original uploaded"}</StatusPill></td>
            <td><div className="row-actions"><button className="button button-secondary button-small" onClick={() => setModal({ type: "customize-resume", resume })}>Tailor to job</button><button className="row-more" title="Download original resume" onClick={() => downloadResume(resume.id, true)}><Download size={15} /></button>{resume.hasCustomizedFile && <button className="row-more" title="Download tailored PDF" onClick={() => downloadResume(resume.id)}><FileText size={15} /></button>}</div></td>
          </tr>)}
          {!items.length && <tr><td colSpan={4}><EmptyState title="No resumes uploaded" detail="Select a candidate and upload a text-based PDF or DOCX file." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  function renderCampaigns() {
    const items = filtered(workspace.emails, (email) => `${email.recipient} ${email.subject} ${email.status}`);
    return <>
      <PageHeader title="Campaigns" subtitle={pageCopy.Campaigns[0]} action={{ label: "Compose outreach", icon: <Plus size={16} /> }} onAction={() => setModal({ type: "outreach" })} />
      <section className="panel data-panel">
        <TableToolbar count={items.length} search={search} onSearch={setSearch} placeholder={pageCopy.Campaigns[1]} />
        <DataTable columns={["RECIPIENT", "SUBJECT", "STATUS", "SENT", "ACTIONS"]}>
          {items.map((email) => <tr key={email._id}>
            <td><div className="data-primary"><span className="avatar avatar-mint">{initials(email.recipient)}</span><span><strong>{email.recipient}</strong><small>{email.message?.slice(0, 80) || "No message preview"}</small></span></div></td><td className="data-metric">{email.subject}</td><td><StatusPill>{email.status}</StatusPill></td><td className="data-metric">{formatDate(email.sentAt || email.createdAt)}</td>
            <td>{email.status === "Sent" && !email.replied ? <button className="button button-secondary button-small" onClick={() => setModal({ type: "schedule-followup", emailId: email._id })}>Schedule follow-up</button> : email.replied ? <span className="reply-snippet">{email.replySnippet || "Reply received"}</span> : "—"}</td>
          </tr>)}
          {!items.length && <tr><td colSpan={5}><EmptyState title="No outreach yet" detail="Compose a message, review it and explicitly approve sending." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  function renderFollowups() {
    const items = filtered(workspace.followups, (followup) => `${followup.emailHistoryId?.recipient || ""} ${followup.emailHistoryId?.subject || ""} ${followup.status}`);
    return <>
      <PageHeader title="Follow-ups" subtitle={pageCopy["Follow-ups"][0]} action={{ label: "Schedule follow-up" }} onAction={() => setModal({ type: "schedule-followup" })} />
      <section className="panel data-panel">
        <TableToolbar count={items.length} search={search} onSearch={setSearch} placeholder={pageCopy["Follow-ups"][1]} />
        <DataTable columns={["RECIPIENT / SUBJECT", "SCHEDULED", "STATUS", "ACTIONS"]}>
          {items.map((followup) => {
            const email = followup.emailHistoryId || {};
            const due = new Date(followup.scheduledAt) <= new Date();
            return <tr key={followup._id}>
              <td><div className="data-primary"><span className="avatar avatar-peach">{initials(email.recipient)}</span><span><strong>{email.recipient || "Recipient unavailable"}</strong><small>{email.subject || "Sent email"}</small></span></div></td>
              <td className="data-metric">{formatDate(followup.scheduledAt, { dateStyle: "medium", timeStyle: "short" })}</td><td><StatusPill>{followup.status}</StatusPill></td>
              <td>{followup.status !== "Sent" && followup.status !== "Cancelled" ? <button className="button button-secondary button-small" onClick={() => openFollowupPreview(followup)} disabled={busy === "followup-preview"}>{due ? "Review & send" : "Preview"}</button> : followup.status}</td>
            </tr>;
          })}
          {!items.length && <tr><td colSpan={4}><EmptyState title="No follow-ups scheduled" detail="Schedule one from a sent email. Replies are excluded automatically." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  function renderReplies() {
    const replies = workspace.emails.filter((email) => email.replied || email.status === "Replied");
    const items = filtered(replies, (email) => `${email.recipient} ${email.subject} ${email.replySnippet || ""}`);
    return <>
      <PageHeader title="Reply tracking" subtitle={pageCopy["Reply tracking"][0]} action={{ label: busy === "sync-inbox" ? "Syncing inbox..." : "Sync inbox", icon: <RefreshCw size={15} /> }} onAction={syncInbox} />
      {syncResult && <div className="inline-notice">Sync checked {syncResult.checkedMessages} message(s); matched {syncResult.matchedReplies} reply/replies.</div>}
      <section className="panel data-panel">
        <TableToolbar count={items.length} search={search} onSearch={setSearch} placeholder={pageCopy["Reply tracking"][1]} />
        <DataTable columns={["REPLY FROM", "SUBJECT", "REPLY", "RECEIVED"]}>
          {items.map((email) => <tr key={email._id}><td><div className="data-primary"><span className="avatar avatar-mint">{initials(email.recipient)}</span><span><strong>{email.recipient}</strong><small>{email.status}</small></span></div></td><td className="data-metric">{email.replySubject || email.subject}</td><td className="reply-snippet">{email.replySnippet || "Reply matched to a sent message."}</td><td className="data-metric">{formatDate(email.replyAt)}</td></tr>)}
          {!items.length && <tr><td colSpan={4}><EmptyState title="No matched replies yet" detail="Sync inbox to look for replies to messages sent from this workspace." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  function renderAnalytics() {
    const stats = workspace.analytics;
    return <>
      <PageHeader title="Analytics" subtitle={pageCopy.Analytics[0]} secondaryAction={{ label: "Refresh metrics", icon: <RefreshCw size={15} /> }} onSecondaryAction={() => loadWorkspace(false)} />
      <section className="metrics-grid live-metrics">
        <Metric label="Candidates" value={stats.candidates} icon={Users} tone="purple" />
        <Metric label="Opportunities" value={stats.jobs} icon={BriefcaseBusiness} tone="blue" />
        <Metric label="Recruiters" value={stats.recruiters} icon={MessageSquareText} tone="green" />
        <Metric label="Emails sent" value={stats.emailsSent} icon={Send} tone="orange" />
        <Metric label="Replies received" value={stats.repliesReceived} icon={Mail} tone="green" />
        <Metric label="Response rate" value={`${stats.responseRate || 0}%`} icon={Activity} tone="purple" />
        <Metric label="Failed emails" value={stats.emailsFailed} icon={X} tone="orange" />
        <Metric label="Follow-ups due" value={stats.followupsDue} icon={CalendarClock} tone="blue" />
      </section>
      <section className="panel analytics-panel">
        <div className="panel-heading"><div><h2>Monthly email activity</h2><p>Daily sends and matched replies this month.</p></div></div>
        {stats.monthlyActivity?.length ? <DataTable columns={["DATE", "SENT", "REPLIES"]}>{stats.monthlyActivity.map((entry) => <tr key={entry._id}><td className="data-metric">{formatDate(entry._id)}</td><td className="data-metric">{entry.sent}</td><td className="data-metric">{entry.replies}</td></tr>)}</DataTable> : <EmptyState title="No activity this month" detail="Sent emails and replies will appear here." />}
      </section>
    </>;
  }

  function renderOverview() {
    const stats = workspace.analytics;
    const latest = workspace.emails.slice(0, 5);
    return <>
      <PageHeader title={`Good ${new Date().getHours() < 12 ? "morning" : "afternoon"}, ${user?.name?.split(" ")[0] || "there"}`} subtitle="Your recruiting workspace, connected to the backend." action={{ label: "Add candidate" }} onAction={() => setModal({ type: "entity", kind: "candidate" })} secondaryAction={{ label: "Add opportunity", icon: <Plus size={15} /> }} onSecondaryAction={() => setModal({ type: "entity", kind: "job" })} />
      <section className="metrics-grid live-metrics">
        <Metric label="Active candidates" value={stats.candidates} icon={Users} tone="purple" />
        <Metric label="Matched opportunities" value={stats.jobs} icon={BriefcaseBusiness} tone="blue" />
        <Metric label="Emails sent" value={stats.emailsSent} icon={Send} tone="green" />
        <Metric label="Response rate" value={`${stats.responseRate || 0}%`} icon={MessageSquareText} tone="orange" />
      </section>
      <section className="overview-actions">
        <button className="panel quick-action" onClick={() => setModal({ type: "outreach" })}><span className="summary-icon summary-purple"><Wand2 size={17} /></span><strong>Draft AI outreach</strong><small>Personalize and approve before sending</small><ArrowRight size={15} /></button>
        <button className="panel quick-action" onClick={() => setModal({ type: "upload-resume" })}><span className="summary-icon summary-blue"><Upload size={17} /></span><strong>Upload resume</strong><small>Extract text and tailor to a job</small><ArrowRight size={15} /></button>
        <button className="panel quick-action" onClick={syncInbox}><span className="summary-icon summary-green"><RefreshCw size={17} /></span><strong>Sync Gmail inbox</strong><small>Match replies to sent outreach</small><ArrowRight size={15} /></button>
        <button className="panel quick-action" onClick={() => setModal({ type: "import-jobs" })}><span className="summary-icon summary-blue"><BriefcaseBusiness size={17} /></span><strong>Import job CSV</strong><small>Bulk add opportunities to your workspace</small><ArrowRight size={15} /></button>
      </section>
      <section className="panel data-panel overview-table">
        <div className="panel-heading"><div><h2>Recent outreach</h2><p>Live email activity from your account</p></div><button className="text-link" onClick={() => setActive("Campaigns")}>View campaigns <ArrowRight size={14} /></button></div>
        <DataTable columns={["RECIPIENT", "SUBJECT", "STATUS", "UPDATED"]}>
          {latest.map((email) => <tr key={email._id}><td className="data-metric">{email.recipient}</td><td className="data-metric">{email.subject}</td><td><StatusPill>{email.status}</StatusPill></td><td className="data-metric">{formatDate(email.sentAt || email.createdAt)}</td></tr>)}
          {!latest.length && <tr><td colSpan={4}><EmptyState title="No outreach yet" detail="Create an approved email campaign to start tracking activity." /></td></tr>}
        </DataTable>
      </section>
    </>;
  }

  if (!token) return <><AuthScreen onAuthenticated={acceptSession} />{toast && <div className="toast" role="status">{toast}</div>}</>;

  const matchingModal = matches && <Modal title={matches.title} description="Exact skill overlap from your saved candidate and job records." onClose={() => setMatches(null)} wide>
    <div className="match-list">{matches.items.map((match) => <article className="match-card" key={`${match.candidateId}-${match.jobId}`}><div><strong>{match.candidateName} · {match.jobTitle}</strong><p>{match.company} — {match.explanation}</p><TagList items={match.matchedSkills} />{match.missingSkills?.length > 0 && <p className="form-hint">Missing: {match.missingSkills.join(", ")}</p>}</div><b>{match.compatibilityScore}%</b></article>)}{!matches.items.length && <EmptyState title="No matching records" detail="Add candidates and jobs to compare skills." />}</div>
  </Modal>;

  return (
    <div className="app-shell">
      <Sidebar active={active} user={user} open={mobileMenu} onClose={() => setMobileMenu(false)} onNavigate={(page) => { setActive(page); setSearch(""); }} onLogout={clearSession} />
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><button className="mobile-menu icon-btn" aria-label="Open menu" onClick={() => setMobileMenu(true)}><Menu size={19} /></button><span>Orbit</span><ChevronRight size={14} /><strong>{active}</strong></div>
          <div className="topbar-actions"><span className="user-email">{user?.email}</span><button className="icon-btn" aria-label="Refresh data" onClick={() => loadWorkspace(false)}><RefreshCw size={16} /></button></div>
        </header>
        <div className="page-content">
          {pageError && <div className="inline-error" role="alert">{pageError}<button onClick={() => loadWorkspace(false)}>Retry</button></div>}
          {loading ? <div className="loading-state"><span className="loading-spinner" />Loading your workspace…</div>
            : active === "Overview" ? renderOverview()
              : active === "Candidates" ? renderCandidates()
                : active === "Job discovery" ? renderJobs()
                  : active === "Recruiters" ? renderRecruiters()
                    : active === "Resume studio" ? renderResumes()
                      : active === "Campaigns" ? renderCampaigns()
                        : active === "Follow-ups" ? renderFollowups()
                          : active === "Reply tracking" ? renderReplies()
                            : active === "Analytics" ? renderAnalytics()
                              : active === "Settings" ? <SettingsPage settings={workspace.settings} health={workspace.health} onSave={(payload) => perform("save-settings", () => api.put("/settings", payload), "Preferences saved.")} onConnectGmail={connectGmail} />
                                : <EmptyState title="Page not found" detail="Choose a section from the sidebar." />}
          {busy && !["followup-preview", "matching"].includes(busy) && <div className="busy-indicator">{busy.replaceAll("-", " ")}…</div>}
        </div>
      </main>
      {modal?.type === "entity" && <EntityForm kind={modal.kind} item={modal.item} candidates={workspace.candidates} jobs={workspace.jobs} onClose={() => setModal(null)} onSave={saveEntity} />}
      {modal?.type === "import-jobs" && <ImportJobsModal onClose={() => setModal(null)} onImport={importJobs} />}
      {modal?.type === "upload-resume" && <ResumeUploadModal candidates={workspace.candidates} onClose={() => setModal(null)} onUpload={uploadResume} />}
      {modal?.type === "customize-resume" && <ResumeCustomizeModal resume={modal.resume} jobs={workspace.jobs} onClose={() => setModal(null)} onCustomize={async (resumeId, jobDescription) => { const result = responseData(await api.post("/resume/customize", { resumeId, jobDescription })); await loadWorkspace(false); return result; }} onGenerate={async (resumeId) => { await api.post("/resume/generate", { resumeId }); await loadWorkspace(false); }} onDownload={(resumeId) => downloadResume(resumeId)} />}
      {modal?.type === "outreach" && <OutreachModal candidates={workspace.candidates} recruiters={workspace.recruiters} jobs={workspace.jobs} onClose={() => setModal(null)} onPersonalize={async (payload) => responseData(await api.post("/ai/personalize", payload))} onSend={(payload) => perform("send-email", () => api.post("/emails/send", payload), "Approved email sent.")} />}
      {modal?.type === "schedule-followup" && <FollowupScheduleModal emails={workspace.emails.filter((email) => !modal.emailId || email._id === modal.emailId)} onClose={() => setModal(null)} onSchedule={(payload) => perform("schedule-followup", () => api.post("/followups/schedule", payload), "Follow-up scheduled.")} />}
      {modal?.type === "followup-preview" && <FollowupPreviewModal followup={modal.followup} preview={modal.preview} onClose={() => setModal(null)} onSend={(id) => perform("send-followup", () => api.post(`/followups/${id}/send`, { approved: true }), "Approved follow-up sent.")} />}
      {matchingModal}
      {toast && <div className="toast" role="status"><span><Check size={15} /></span>{toast}<button aria-label="Dismiss notification" onClick={() => setToast("")}><X size={15} /></button></div>}
    </div>
  );
}
