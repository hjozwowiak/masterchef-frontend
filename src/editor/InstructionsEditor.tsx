import { useRef, useState } from "react";
import { api, Photo } from "../api";

interface Props {
  value: string;
  photos: Photo[];
  coverId: number | null;
  error?: string;
  onChange: (value: string) => void;
  onPhotoAdded: (photo: Photo) => void;
  onCover: (id: number | null) => void;
}

/** Puts `snippet` on its own paragraph at the cursor and returns the new text and cursor. */
function insertBlock(text: string, at: number, snippet: string): { text: string; cursor: number } {
  const before = text.slice(0, at).replace(/\s+$/, "");
  const after = text.slice(at).replace(/^\s+/, "");
  const head = before ? before + "\n\n" : "";
  const result = head + snippet + "\n\n" + after;
  return { text: result, cursor: (head + snippet + "\n\n").length };
}

export default function InstructionsEditor({ value, photos, coverId, error, onChange, onPhotoAdded, onCover }: Props) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  // Where the cursor was before the file picker took the focus.
  const cursor = useRef<number | null>(null);
  const [upload, setUpload] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const rememberCursor = () => {
    if (textarea.current) cursor.current = textarea.current.selectionStart;
  };

  const insert = (snippet: string, text: string) => {
    const at = cursor.current === null ? text.length : Math.min(cursor.current, text.length);
    const next = insertBlock(text, at, snippet);
    cursor.current = next.cursor;
    onChange(next.text);
    return next.text;
  };

  const uploadFiles = (files: FileList) => {
    const list: File[] = [];
    for (let n = 0; n < files.length; n++) list.push(files[n]);
    setUploadError(null);

    // One after another, each inserted where the previous one ended.
    let text = value;
    const next = (index: number): Promise<void> => {
      if (index >= list.length) return Promise.resolve();
      const label = list.length > 1 ? "Uploading photo " + (index + 1) + " of " + list.length : "Uploading photo";
      setUpload(label + "…");
      return api.uploadPhoto(list[index], "", (p) => setUpload(label + ": " + p + "%")).then((photo) => {
        onPhotoAdded(photo);
        text = insert(photo.markdown, text);
        return next(index + 1);
      });
    };

    next(0)
      .catch((e: Error) => setUploadError(e.message))
      .then(() => {
        setUpload(null);
        if (fileInput.current) fileInput.current.value = "";
      });
  };

  const showPreview = () => {
    api.preview(value).then((r) => setPreview(r.html), (e: Error) => setUploadError(e.message));
  };

  return (
    <div>
      <div className="mdtools">
        <button type="button" className="btn btn--small btn--ghost" disabled={upload !== null}
          onClick={() => {
            rememberCursor();
            if (fileInput.current) fileInput.current.click();
          }}>
          📷 Add photo
        </button>
        {preview === null ? (
          <button type="button" className="btn btn--small btn--ghost" onClick={showPreview}>Preview</button>
        ) : (
          <button type="button" className="btn btn--small btn--ghost" onClick={() => setPreview(null)}>Back to editing</button>
        )}
        <input ref={fileInput} type="file" accept="image/*" multiple className="hidden"
          onChange={(e) => e.target.files && e.target.files.length && uploadFiles(e.target.files)} />
      </div>
      {upload && <p className="small muted">{upload}</p>}
      {uploadError && <p className="error">{uploadError}</p>}

      {preview === null ? (
        <textarea ref={textarea} className="input mdtext" value={value} rows={14} readOnly={upload !== null}
          placeholder={"1. Pokrój cebulę.\n2. Zeszklij ją na maśle.\n\nA photo goes where the cursor is."}
          onChange={(e) => onChange(e.target.value)} onBlur={rememberCursor} onKeyUp={rememberCursor}
          onClick={rememberCursor} />
      ) : (
        <div className="note preview" dangerouslySetInnerHTML={{ __html: preview || "<p>Nothing to show yet.</p>" }} />
      )}
      {error && <span className="fielderror">{error}</span>}
      <p className="small muted">
        A new line starts a new line; an empty line starts a new paragraph. **bold**, "1." for steps, "-" for a list.
      </p>

      {photos.length > 0 && (
        <div>
          <p className="cardlabel">Photos</p>
          <div className="photostrip">
            {photos.map((p) => (
              <div key={p.id} className={"photostrip__item" + (p.id === coverId ? " photostrip__item--cover" : "")}>
                <img src={p.urls.thumb} alt="" />
                <button type="button" className="linkbtn" onClick={() => onCover(p.id === coverId ? null : p.id)}>
                  {p.id === coverId ? "✓ Cover" : "Make cover"}
                </button>
                <button type="button" className="linkbtn" onClick={() => insert(p.markdown, value)}>Insert</button>
              </div>
            ))}
          </div>
          <p className="small muted">Without a cover, the list shows the first photo of the instructions.</p>
        </div>
      )}
    </div>
  );
}
