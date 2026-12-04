import { useEffect, useState } from "react";
import { api } from "./api";
import AutofillPanel from "./components/AutofillPanel";
import ProfileEditor from "./components/ProfileEditor";
import Sidebar from "./components/Sidebar";
import ToastRegion, { useToast } from "./components/Toast";
import { PlusIcon, UserIcon } from "./icons";
import { Button, EmptyState } from "./ui";

const blank = () => ({
  name: "New profile", job_types: [], locations: [], keywords: [], accepts_remote: true,
  personal: { first_name: "", last_name: "", email: "", phone: "", address: "", city: "", state: "", zip: "", country: "United States", linkedin: "", github: "", portfolio: "", current_company: "", current_title: "" },
  answers: { work_authorized: "Yes", needs_sponsorship: "No", willing_relocate: "Yes", salary: "", start_date: "", how_heard: "" },
  cover_letter: "",
});

export default function App() {
  const [profiles, setProfiles] = useState([]);
  const [sel, setSel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [creating, setCreating] = useState(false);
  const { toast, notify, dismiss } = useToast();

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
  const retryLoad = () => { setLoading(true); setLoadError(""); load(); };
  useEffect(() => { load().then((l) => l[0] && setSel(l[0].id)); }, []);
  const current = profiles.find((p) => p.id === sel);

  const add = async () => {
    setCreating(true);
    try {
      const p = await api.create(blank());
      await load(); setSel(p.id);
      notify("Profile created");
    } catch (e) {
      notify(`Could not create profile: ${e.message}`, "error");
    } finally {
      setCreating(false);
    }
  };

  // The copy starts without a resume so a resume is never attached to the wrong profile by accident.
  const dup = async () => {
    try {
      const { id, resume_file, resume_name, ...rest } = current;
      const p = await api.create({ ...rest, name: rest.name + " (copy)" });
      await load(); setSel(p.id);
      notify("Profile duplicated");
    } catch (e) {
      notify(`Could not duplicate profile: ${e.message}`, "error");
    }
  };

  const afterDelete = async () => { const l = await load(); setSel(l[0]?.id ?? null); };

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to editor</a>
      <Sidebar profiles={profiles} loading={loading} error={loadError} onRetry={retryLoad}
        selectedId={sel} onSelect={setSel} onCreate={add} creating={creating} />
      <div className="workspace">
        <main className="main" id="main" tabIndex={-1}>
          <h1 className="visually-hidden">JobPilot</h1>
          {current ? (
            <ProfileEditor profile={current} onSaved={load} onDuplicate={dup}
              onDeleted={afterDelete} notify={notify} />
          ) : !loading && !loadError && (
            <EmptyState icon={<UserIcon size={20} />} title="Create your first profile"
              action={<Button variant="primary" icon={<PlusIcon size={14} />} loading={creating} onClick={add}>New profile</Button>}>
              A profile holds a resume, the jobs and places it is for, and answers to common questions.
            </EmptyState>
          )}
        </main>
        <aside className="autofill" aria-label="Autofill">
          <AutofillPanel profiles={profiles} selectedId={sel} />
        </aside>
      </div>
      <ToastRegion toast={toast} onDismiss={dismiss} />
    </div>
  );
}
