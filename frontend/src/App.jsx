import { useEffect, useState } from "react";
import { api } from "./api";
import ProfileEditor from "./components/ProfileEditor";
import Sidebar from "./components/Sidebar";

const blank = () => ({
  name: "New profile", job_types: [], locations: [], keywords: [], accepts_remote: true,
  personal: { first_name: "", last_name: "", email: "", phone: "", address: "", city: "", state: "", zip: "", country: "United States", linkedin: "", github: "", portfolio: "", current_company: "", current_title: "" },
  answers: { work_authorized: "Yes", needs_sponsorship: "No", willing_relocate: "Yes", salary: "", start_date: "", how_heard: "" },
  cover_letter: "",
});

const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ""; } };
const onAllowlist = (host, domains) => domains.some((d) => host === d || host.endsWith("." + d));


function Field({ label, value, onChange, wide }) {
  return (
    <label className={"field" + (wide ? " field-wide" : "")}>
      <span>{label}</span>
      <input value={value || ""} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function AutofillPanel({ profiles, selectedId }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loc, setLoc] = useState("");
  const [remote, setRemote] = useState(false);
  const [ranked, setRanked] = useState([]);
  const [pid, setPid] = useState(selectedId);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const [err, setErr] = useState("");
  const [atsDomains, setAtsDomains] = useState([]);
  useEffect(() => { if (selectedId) setPid(selectedId); }, [selectedId]);
  useEffect(() => { api.atsDomains().then(setAtsDomains).catch(() => {}); }, []);
  const host = hostOf(url);
  const unknownHost = host && atsDomains.length > 0 && !onAllowlist(host, atsDomains);

  const suggest = async () => {
    const r = await api.suggest(title, loc, remote); setRanked(r);
    if (r.length && r[0].score > 0) setPid(r[0].id);
  };
  const run = async () => {
    setBusy(true); setErr(""); setReport(null);
    try { setReport(await api.autofill(pid, url)); } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div className="panel">
      <h2>Autofill a job</h2>
      <div className="grid">
        <Field label="Job title" value={title} onChange={setTitle} />
        <Field label="Job location" value={loc} onChange={setLoc} />
      </div>
      <div className="row">
        <label><input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} /> Remote</label>
        <button className="btn" onClick={suggest}>Suggest best profile</button>
      </div>
      {ranked.length > 0 && (
        <ul className="ranked">
          {ranked.map((r) => (
            <li key={r.id} className={r.id === pid ? "sel" : ""} onClick={() => setPid(r.id)}>
              <b>{r.name}</b> · score {r.score} <small>{r.reasons.join("; ")}</small>
            </li>
          ))}
        </ul>
      )}
      <label className="field wide"><span>Profile to use</span>
        <select value={pid || ""} onChange={(e) => setPid(Number(e.target.value))}>
          <option value="">Select…</option>
          {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <Field label="Application page URL" wide value={url} onChange={setUrl} />
      {unknownHost && (
        <p className="warn">
          <b>{host}</b> is not a known application system. Profile data will be entered on this site;
          confirm it is the employer's real application page before continuing.
        </p>
      )}
      <button className="btn btn-primary" disabled={!pid || !url || busy} onClick={run}>{busy ? "Filling…" : "Open & autofill"}</button>
      <p className="hint">A browser window opens, fills what it can and stops. You review and click Submit yourself.</p>
      {err && <p className="err">{err}</p>}
      {report && (
        <div className="report">
          <div className={"target" + (report.host_is_ats ? "" : " unknown")}>
            <small>Filled on</small>
            <b>{report.host}</b>
            {!report.host_is_ats && <small>Not a known application system</small>}
          </div>
          <b>Filled ({report.filled.length})</b>
          <ul>{report.filled.map((x, i) => <li key={i}>✓ {x}</li>)}</ul>
          <b>Needs you ({report.skipped.length})</b>
          <ul>{report.skipped.map((x, i) => <li key={i}>• {x}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [profiles, setProfiles] = useState([]);
  const [sel, setSel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const l = await api.list();
      setProfiles(l); setLoadError("");
      return l;
    } catch (e) {
      setLoadError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load().then((l) => l[0] && setSel(l[0].id)); }, []);
  const current = profiles.find((p) => p.id === sel);

  const add = async () => {
    setCreating(true);
    try { const p = await api.create(blank()); await load(); setSel(p.id); } finally { setCreating(false); }
  };
  const dup = async () => { const { id, resume_file, resume_name, ...rest } = current; const p = await api.create({ ...rest, name: rest.name + " (copy)" }); await load(); setSel(p.id); };

  return (
    <div className="app">
      <Sidebar profiles={profiles} loading={loading} error={loadError} onRetry={load}
        selectedId={sel} onSelect={setSel} onCreate={add} creating={creating} />
      <div className="workspace">
        <main className="main">
          {current ? (
            <ProfileEditor profile={current} onSaved={load} onDuplicate={dup}
              onDeleted={async () => { const l = await load(); setSel(l[0]?.id ?? null); }} />
          ) : <p>Create your first profile to get started.</p>}
        </main>
        <aside className="autofill" aria-label="Autofill"><AutofillPanel profiles={profiles} selectedId={sel} /></aside>
      </div>
    </div>
  );
}
