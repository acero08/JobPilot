import { useEffect, useState } from "react";
import { api } from "./api";
import AutofillPanel from "./components/AutofillPanel";
import ProfileEditor from "./components/ProfileEditor";
import Sidebar from "./components/Sidebar";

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
