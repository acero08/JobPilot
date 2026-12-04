import { AlertIcon, CheckIcon } from "../icons";
import { Chip } from "../ui";

// The backend reports each field as a short string: "label -> value" for a
// filled choice, "label (reason)" for a skipped field. Split them for display.
function parseFilled(item) {
  const arrow = item.split(" -> ");
  if (arrow.length > 1) return { label: arrow[0], detail: arrow.slice(1).join(" -> ") };
  const paren = item.match(/^(.*?) \((.*)\)$/);
  if (paren) return { label: paren[1], detail: paren[2] };
  return { label: item, detail: "" };
}

function parseSkipped(item) {
  const paren = item.match(/^(.*?) \((.*)\)$/);
  const label = paren ? paren[1] : item;
  const reason = paren ? paren[2] : "";
  if (reason.startsWith("not a known application system")) return { label, detail: "Embedded form from another site", tone: "warning", status: "Skipped" };
  if (reason.startsWith("profile has no")) return { label, detail: reason.replace("profile has no", "Profile has no"), tone: "warning", status: "Missing" };
  if (reason.startsWith("error")) return { label, detail: reason, tone: "danger", status: "Error" };
  if (reason.startsWith("no option matching")) return { label, detail: reason.replace("no option", "No option"), tone: "warning", status: "No match" };
  return { label, detail: reason || "No matching profile field", tone: "neutral", status: "Not matched" };
}

export default function ResultList({ title, items, kind }) {
  const rows = items.map(kind === "filled"
    ? (i) => ({ ...parseFilled(i), tone: "success", status: "Filled" })
    : parseSkipped);

  return (
    <section className="result-group">
      <h3 className="result-title">{title}<span className="result-count">{items.length}</span></h3>
      {rows.length === 0 ? (
        <p className="result-empty">{kind === "filled" ? "Nothing was filled." : "Nothing needs your input."}</p>
      ) : (
        <ul className="result-list">
          {rows.map((r, i) => (
            <li key={i} className="result-row">
              <Chip tone={r.tone} icon={r.tone === "success" ? <CheckIcon size={12} /> : <AlertIcon size={12} />}>
                {r.status}
              </Chip>
              <span className="result-label">{r.label}</span>
              {r.detail && <span className="result-detail">{r.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
