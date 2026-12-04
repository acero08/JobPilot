import { useRef, useState } from "react";
import { FileIcon, UploadIcon } from "../icons";
import { Button, ErrorNotice, Spinner } from "../ui";

const ACCEPT = ".pdf,.doc,.docx";

function formatSize(bytes) {
  if (bytes == null) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// The server stores only the file name, so the size is known only for a file
// chosen in the current session.
export default function ResumeDrop({ fileName, fileSize, uploading, error, onFile, onRetry }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);

  const pick = () => input.current?.click();
  const take = (files) => { if (files && files[0]) onFile(files[0]); };

  return (
    <div>
      <div
        className={"dropzone" + (dragging ? " is-dragging" : "") + (fileName ? " has-file" : "")}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files); }}
      >
        {fileName ? (
          <div className="file-row">
            <span className="file-icon"><FileIcon size={20} /></span>
            <div className="file-info">
              <p className="file-name">{fileName}</p>
              <p className="file-meta">{fileSize != null ? formatSize(fileSize) : "Current resume"}</p>
            </div>
            <Button size="sm" icon={<UploadIcon size={14} />} onClick={pick} disabled={uploading}>Replace</Button>
          </div>
        ) : (
          <div className="dropzone-empty">
            <UploadIcon size={20} />
            <p><strong>Drop a resume here</strong> or</p>
            <Button size="sm" onClick={pick} disabled={uploading}>Choose file</Button>
            <p className="file-meta">PDF, DOC or DOCX</p>
          </div>
        )}
        {uploading && <div className="dropzone-busy"><Spinner /> Uploading…</div>}
        <input ref={input} type="file" accept={ACCEPT} className="visually-hidden" tabIndex={-1}
          aria-label="Resume file" onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      </div>
      {error && <ErrorNotice message={error} onRetry={onRetry} />}
    </div>
  );
}
