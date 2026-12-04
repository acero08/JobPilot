import { useEffect, useState } from "react";
import { api } from "../api";
import { ChatIcon, CheckIcon, CopyIcon, FileIcon, PenIcon, TargetIcon, TrashIcon, UserIcon } from "../icons";
import { Button, Card, Field, IconButton, SelectField } from "../ui";
import ResumeDrop from "./ResumeDrop";

const PERSONAL_FIELDS = [
  ["first_name", "First name", "Jane"],
  ["last_name", "Last name", "Doe"],
  ["email", "Email", "jane@example.com", "email"],
  ["phone", "Phone", "555-0100", "tel"],
  ["address", "Street address", "123 Main St"],
  ["city", "City", "Springfield"],
  ["state", "State or region", "IL"],
  ["zip", "ZIP or postal code", "62701"],
  ["country", "Country", "United States"],
  ["linkedin", "LinkedIn", "https://linkedin.com/in/janedoe", "url"],
  ["github", "GitHub", "https://github.com/janedoe", "url"],
  ["portfolio", "Portfolio or website", "https://janedoe.dev", "url"],
  ["current_company", "Current company", "Acme Corp"],
  ["current_title", "Current title", "Software Engineer"],
];

const YES_NO = ["Yes", "No"];

const toList = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
const toText = (a) => (a || []).join(", ");

// Keeps the typed text so commas and spaces survive while editing, and reports
// the parsed list upward.
function ListField({ value, onChange, ...rest }) {
  const [text, setText] = useState(toText(value));
  useEffect(() => {
    if (toText(toList(text)) !== toText(value)) setText(toText(value));
  }, [value]);
  return <Field {...rest} value={text} onChange={(t) => { setText(t); onChange(toList(t)); }} />;
}

export default function ProfileEditor({ profile, onSaved, onDeleted, onDuplicate, notify }) {
  const [p, setP] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [lastFile, setLastFile] = useState(null);
  const [fileSize, setFileSize] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    setP(profile); setSaveError(""); setUploadError(""); setFileSize(null);
    setConfirmDelete(false); setDeleteError("");
  }, [profile.id]);

  const dirty = JSON.stringify(p) !== JSON.stringify(profile);
  const set = (k, v) => setP((cur) => ({ ...cur, [k]: v }));
  const sub = (g, k, v) => setP((cur) => ({ ...cur, [g]: { ...(cur[g] || {}), [k]: v } }));

  const persist = async () => {
    const s = await api.save(p.id, p);
    setP(s);
    await onSaved(s);
    return s;
  };

  const save = async () => {
    setSaving(true); setSaveError("");
    try { await persist(); notify?.("Profile saved"); } catch (e) { setSaveError(e.message); } finally { setSaving(false); }
  };

  // Pending edits are saved first so the upload response cannot overwrite them.
  const upload = async (file) => {
    setLastFile(file); setUploading(true); setUploadError("");
    try {
      await persist();
      const s = await api.upload(p.id, file);
      setP(s); await onSaved(s); setFileSize(file.size);
      notify?.("Resume uploaded");
    } catch (e) {
      setUploadError(`Upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    setDeleting(true); setDeleteError("");
    try { await api.remove(p.id); notify?.("Profile deleted"); await onDeleted(p.id); }
    catch (e) { setDeleteError(e.message); setDeleting(false); }
  };

  return (
    <div className="editor">
      <div className="editor-header">
        <Field label="Profile name" value={p.name} onChange={(v) => set("name", v)}
          placeholder="Software Engineer – Springfield" inputClassName="input-title" />
      </div>

      <Card title="Personal" icon={<UserIcon />} description="Contact details entered into application forms.">
        <div className="form-grid">
          {PERSONAL_FIELDS.map(([k, label, ph, type]) => (
            <Field key={k} label={label} placeholder={ph} type={type}
              value={p.personal?.[k]} onChange={(v) => sub("personal", k, v)} />
          ))}
        </div>
      </Card>

      <Card title="Targeting" icon={<TargetIcon />} description="Used to suggest the best profile for a job.">
        <div className="form-grid">
          <ListField label="Job types" placeholder="software engineer, backend developer"
            hint="Separate with commas." value={p.job_types} onChange={(v) => set("job_types", v)} />
          <ListField label="Locations" placeholder="Springfield, Shelbyville"
            hint="Separate with commas." value={p.locations} onChange={(v) => set("locations", v)} />
          <ListField label="Extra keywords" placeholder="python, react"
            value={p.keywords} onChange={(v) => set("keywords", v)} />
          <SelectField label="Open to remote roles" options={YES_NO}
            value={p.accepts_remote ? "Yes" : "No"} onChange={(v) => set("accepts_remote", v === "Yes")} />
        </div>
      </Card>

      <Card title="Common answers" icon={<ChatIcon />} description="Answers to questions most applications ask.">
        <div className="form-grid">
          <SelectField label="Authorized to work" options={YES_NO}
            value={p.answers?.work_authorized} onChange={(v) => sub("answers", "work_authorized", v)} />
          <SelectField label="Needs visa sponsorship" options={YES_NO}
            value={p.answers?.needs_sponsorship} onChange={(v) => sub("answers", "needs_sponsorship", v)} />
          <SelectField label="Willing to relocate" options={YES_NO}
            value={p.answers?.willing_relocate} onChange={(v) => sub("answers", "willing_relocate", v)} />
          <Field label="Salary expectation" placeholder="$90,000"
            value={p.answers?.salary} onChange={(v) => sub("answers", "salary", v)} />
          <Field label="Start date" placeholder="Two weeks after an offer"
            value={p.answers?.start_date} onChange={(v) => sub("answers", "start_date", v)} />
          <Field label="How did you hear about us" placeholder="Company website"
            value={p.answers?.how_heard} onChange={(v) => sub("answers", "how_heard", v)} />
        </div>
      </Card>

      <Card title="Cover letter" icon={<PenIcon />} description="Entered into cover letter and “why this role” fields.">
        <Field label="Template text" area rows={8} wide placeholder="Dear hiring team, …"
          value={p.cover_letter} onChange={(v) => set("cover_letter", v)} />
      </Card>

      <Card title="Resume" icon={<FileIcon />} description="Attached to the application's resume upload field.">
        <ResumeDrop fileName={p.resume_name} fileSize={fileSize} uploading={uploading}
          error={uploadError} onFile={upload} onRetry={lastFile ? () => upload(lastFile) : undefined} />
      </Card>

      <div className="save-bar" role="region" aria-label="Save changes">
        {confirmDelete ? (
          <>
            <p className="save-status save-status-danger" role="alert">
              Delete “{p.name || "this profile"}” and its resume? This cannot be undone.
            </p>
            {deleteError && <p className="save-error">{deleteError}</p>}
            <div className="save-actions">
              <Button onClick={() => setConfirmDelete(false)} disabled={deleting} autoFocus>Cancel</Button>
              <Button variant="danger-solid" icon={<TrashIcon size={14} />} loading={deleting} onClick={remove}>
                Delete profile
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="save-status" aria-live="polite">
              {dirty
                ? <><span className="status-dot" aria-hidden="true" />Unsaved changes</>
                : <><CheckIcon size={14} />All changes saved</>}
            </p>
            {saveError && (
              <p className="save-error" role="alert">
                Save failed: {saveError}{" "}
                <button type="button" className="link-btn" onClick={save}>Retry</button>
              </p>
            )}
            <div className="save-actions">
              <IconButton label="Duplicate profile" icon={<CopyIcon />} onClick={onDuplicate} />
              <IconButton label="Delete profile" variant="danger" icon={<TrashIcon />} onClick={() => setConfirmDelete(true)} />
              <Button variant="primary" loading={saving} disabled={!dirty || saving} onClick={save}>Save profile</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
