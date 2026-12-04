import { useId } from "react";
import { AlertIcon, RetryIcon } from "./icons";

export function Button({ variant = "secondary", size, icon, loading, children, className = "", ...rest }) {
  const cls = ["btn", `btn-${variant}`, size && `btn-${size}`, className].filter(Boolean).join(" ");
  return (
    <button type="button" className={cls} aria-busy={loading || undefined} {...rest}>
      {loading ? <Spinner /> : icon}
      {children && <span>{children}</span>}
    </button>
  );
}

// Icon-only button. The label is both the accessible name and the tooltip text.
export function IconButton({ label, icon, variant = "ghost", ...rest }) {
  return (
    <button type="button" className={`icon-btn icon-btn-${variant}`} aria-label={label} data-tip={label} {...rest}>
      {icon}
    </button>
  );
}

export function Field({ label, value, onChange, placeholder, hint, area, rows = 6, type = "text", wide, inputClassName }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const Tag = area ? "textarea" : "input";
  return (
    <div className={"field" + (wide ? " field-wide" : "")}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} type={area ? undefined : type} value={value ?? ""} placeholder={placeholder}
        rows={area ? rows : undefined} aria-describedby={hintId} className={inputClassName}
        onChange={(e) => onChange(e.target.value)} />
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, value, onChange, options, placeholder, wide }) {
  const id = useId();
  return (
    <div className={"field" + (wide ? " field-wide" : "")}>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const { value: v, label: l } = typeof o === "object" ? o : { value: o, label: o };
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
    </div>
  );
}

export function Card({ title, icon, description, children }) {
  const id = useId();
  return (
    <section className="card" aria-labelledby={id}>
      <header className="card-header">
        {icon && <span className="card-icon">{icon}</span>}
        <div>
          <h2 id={id} className="card-title">{title}</h2>
          {description && <p className="card-description">{description}</p>}
        </div>
      </header>
      <div className="card-body">{children}</div>
    </section>
  );
}

export function Chip({ tone = "neutral", icon, children }) {
  return <span className={`chip chip-${tone}`}>{icon}{children}</span>;
}

export function Spinner({ label }) {
  return (
    <span className="spinner" role={label ? "status" : undefined}>
      {label && <span className="visually-hidden">{label}</span>}
    </span>
  );
}

export function EmptyState({ icon, title, children, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
      {action}
    </div>
  );
}

export function ErrorNotice({ message, onRetry, retryLabel = "Try again" }) {
  return (
    <div className="notice notice-danger" role="alert">
      <AlertIcon />
      <p>{message}</p>
      {onRetry && <Button size="sm" icon={<RetryIcon size={14} />} onClick={onRetry}>{retryLabel}</Button>}
    </div>
  );
}
