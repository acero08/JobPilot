import { PlusIcon, UserIcon } from "../icons";
import { Button, Chip, EmptyState, ErrorNotice } from "../ui";

const MAX_CHIPS = 3;

function ProfileItem({ profile, active, onSelect }) {
  const types = profile.job_types || [];
  const locations = (profile.locations || []).join(", ");
  return (
    <li>
      <button type="button" className={"profile-item" + (active ? " is-active" : "")}
        aria-current={active ? "true" : undefined} onClick={() => onSelect(profile.id)}>
        <span className="profile-name">{profile.name || "Untitled profile"}</span>
        {types.length > 0 && (
          <span className="profile-chips">
            {types.slice(0, MAX_CHIPS).map((t) => <Chip key={t}>{t}</Chip>)}
            {types.length > MAX_CHIPS && <Chip>+{types.length - MAX_CHIPS}</Chip>}
          </span>
        )}
        <span className="profile-meta">
          {locations || (profile.accepts_remote ? "Remote" : "No locations")}
        </span>
      </button>
    </li>
  );
}

export default function Sidebar({ profiles, loading, error, onRetry, selectedId, onSelect, onCreate, creating }) {
  return (
    <aside className="sidebar" aria-label="Profiles">
      <div className="sidebar-header">
        <p className="brand">JobPilot</p>
        <Button variant="primary" size="sm" icon={<PlusIcon size={14} />} loading={creating} onClick={onCreate}>
          New profile
        </Button>
      </div>

      {error && <ErrorNotice message={`Could not load profiles: ${error}`} onRetry={onRetry} />}

      {loading && !error && (
        <ul className="profile-list" aria-busy="true" aria-label="Loading profiles">
          {[0, 1, 2].map((i) => <li key={i} className="skeleton skeleton-item" />)}
        </ul>
      )}

      {!loading && !error && profiles.length === 0 && (
        <EmptyState icon={<UserIcon size={20} />} title="No profiles yet">
          Create one profile for each kind of job you apply to.
        </EmptyState>
      )}

      {!loading && profiles.length > 0 && (
        <ul className="profile-list">
          {profiles.map((p) => (
            <ProfileItem key={p.id} profile={p} active={p.id === selectedId} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </aside>
  );
}
