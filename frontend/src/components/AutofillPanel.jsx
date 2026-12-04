import { useEffect, useId, useState } from "react";
import { api } from "../api";
import { AlertIcon, GlobeIcon, InboxIcon, InfoIcon, PlayIcon, SearchIcon } from "../icons";
import { Button, EmptyState, ErrorNotice, Field, SelectField } from "../ui";
import ResultList from "./ResultList";

const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ""; } };
const onAllowlist = (host, domains) => domains.some((d) => host === d || host.endsWith("." + d));

function HostBanner({ host, known, prefix }) {
  return (
    <div className={"host-banner " + (known ? "is-known" : "is-unknown")}>
      {known ? <GlobeIcon size={18} /> : <AlertIcon size={18} />}
      <div className="host-body">
        <p className="host-label">{prefix} · {known ? "Known application system" : "Not a known application system"}</p>
        <p className="host-name">{host}</p>
        {!known && (
          <p className="host-note">
            Profile data will be entered on this site. Confirm it is the employer's real application page.
          </p>
        )}
      </div>
    </div>
  );
}

function Suggestions({ ranked, pid, onPick }) {
  const max = Math.max(1, ...ranked.map((r) => r.score));
  return (
    <ul className="ranked" aria-label="Suggested profiles">
      {ranked.map((r) => (
        <li key={r.id}>
          <button type="button" className={"ranked-item" + (r.id === pid ? " is-selected" : "")}
            aria-pressed={r.id === pid} onClick={() => onPick(r.id)}>
            <span className="ranked-top">
              <span className="ranked-name">{r.name}</span>
              <span className="ranked-score">{r.score}</span>
            </span>
            <span className="score-bar" aria-hidden="true">
              <span style={{ width: `${(r.score / max) * 100}%` }} />
            </span>
            <span className="ranked-reasons">{r.reasons.length ? r.reasons.join(" · ") : "No match"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function AutofillPanel({ profiles, selectedId }) {
  const titleId = useId();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loc, setLoc] = useState("");
  const [remote, setRemote] = useState(false);
  const [ranked, setRanked] = useState([]);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState("");
  const [pid, setPid] = useState(selectedId);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const [err, setErr] = useState("");
  const [atsDomains, setAtsDomains] = useState([]);

  useEffect(() => { if (selectedId) setPid(selectedId); }, [selectedId]);
  useEffect(() => { api.atsDomains().then(setAtsDomains).catch(() => {}); }, []);

  const host = hostOf(url);
  const hostKnown = host && onAllowlist(host, atsDomains);

  const suggest = async () => {
    setSuggesting(true); setSuggestError("");
    try {
      const r = await api.suggest(title, loc, remote);
      setRanked(r);
      if (r.length && r[0].score > 0) setPid(r[0].id);
    } catch (e) {
      setSuggestError(e.message);
    } finally {
      setSuggesting(false);
    }
  };

  const run = async () => {
    setBusy(true); setErr(""); setReport(null);
    try { setReport(await api.autofill(pid, url)); } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <section className="panel" aria-labelledby={titleId}>
      <div>
        <h2 id={titleId} className="panel-title">Autofill a job</h2>
        <p className="panel-subtitle">A browser window opens and fills what it can. You review and submit.</p>
      </div>

      <Field label="Application page URL" type="url" value={url} onChange={setUrl}
        placeholder="https://boards.greenhouse.io/acme/jobs/123" inputClassName="input-url" />
      {/* After a run the result banner names the host, so the preview banner would repeat it. */}
      {host && atsDomains.length > 0 && !(report && report.host === host) && (
        <HostBanner host={host} known={hostKnown} prefix="Target" />
      )}

      <SelectField label="Profile to use" placeholder="Select a profile…"
        value={pid ? String(pid) : ""} onChange={(v) => setPid(v ? Number(v) : null)}
        options={profiles.map((p) => ({ value: String(p.id), label: p.name || "Untitled profile" }))} />

      <details className="suggest">
        <summary>Find the best profile for this job</summary>
        <div className="suggest-body">
          <div className="form-grid">
            <Field label="Job title" value={title} onChange={setTitle} placeholder="Backend Engineer" />
            <Field label="Job location" value={loc} onChange={setLoc} placeholder="Springfield" />
          </div>
          <div className="suggest-actions">
            <label className="checkbox">
              <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} /> Remote role
            </label>
            <Button size="sm" icon={<SearchIcon size={14} />} loading={suggesting} onClick={suggest}>Suggest</Button>
          </div>
          {suggestError && <ErrorNotice message={`Could not rank profiles: ${suggestError}`} onRetry={suggest} />}
          {ranked.length > 0 && <Suggestions ranked={ranked} pid={pid} onPick={setPid} />}
        </div>
      </details>

      <Button variant="primary" size="lg" className="btn-block" icon={<PlayIcon size={16} />}
        loading={busy} disabled={!pid || !url || busy} onClick={run}>
        {busy ? "Filling the form…" : "Open & autofill"}
      </Button>

      <div className="results" aria-live="polite" aria-busy={busy}>
        {err && <ErrorNotice message={`Autofill failed: ${err}`} onRetry={run} />}
        {busy && (
          <div className="results-loading" aria-hidden="true">
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line short" />
          </div>
        )}
        {!busy && !err && !report && (
          <EmptyState icon={<InboxIcon size={20} />} title="No results yet">
            After a run, filled fields and fields that need you appear here.
          </EmptyState>
        )}
        {report && (
          <>
            <HostBanner host={report.host} known={report.host_is_ats} prefix="Filled on" />
            <div className="notice notice-info">
              <InfoIcon />
              <p>Review the form in the browser window and submit it yourself.</p>
            </div>
            <ResultList title="Filled" kind="filled" items={report.filled} />
            <ResultList title="Needs you" kind="skipped" items={report.skipped} />
          </>
        )}
      </div>
    </section>
  );
}
