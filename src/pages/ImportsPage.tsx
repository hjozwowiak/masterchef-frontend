import { useEffect, useRef, useState } from "react";
import { api, ApiError, RecipeImport } from "../api";
import Recorder, { Recording } from "../editor/Recorder";
import { navigate } from "../router";
import { importLabel, statusLabel } from "./importText";

const MAX_PHOTOS = 10;

interface PickedPhoto {
  file: File;
  url: string;
}

/** Text, a voice memo and photos in; the AI turns them into a draft recipe. */
export default function ImportsPage() {
  const [text, setText] = useState("");
  const [recording, setRecording] = useState<Recording | null>(null);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [imports, setImports] = useState<RecipeImport[] | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const photoList = useRef(photos);
  photoList.current = photos;

  useEffect(() => {
    api.imports().then(setImports, () => setImports([]));
    return () => photoList.current.forEach((p) => URL.revokeObjectURL(p.url));
  }, []);

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    const added: PickedPhoto[] = [];
    for (let n = 0; n < files.length && photos.length + added.length < MAX_PHOTOS; n++) {
      added.push({ file: files[n], url: URL.createObjectURL(files[n]) });
    }
    if (photos.length + files.length > MAX_PHOTOS) setMessage("At most " + MAX_PHOTOS + " photos.");
    setPhotos(photos.concat(added));
    if (fileInput.current) fileInput.current.value = "";
  };

  const removePhoto = (index: number) => {
    URL.revokeObjectURL(photos[index].url);
    setPhotos(photos.filter((_, n) => n !== index));
  };

  const empty = text.trim() === "" && !recording && photos.length === 0;

  const submit = () => {
    setMessage(null);
    setProgress(0);
    api
      .createImport(
        { text, audio: recording && recording.blob, audioName: recording ? recording.name : "", photos: photos.map((p) => p.file) },
        setProgress,
      )
      .then(
        (created) => navigate("/imports/" + created.id),
        (e: ApiError) => {
          setProgress(null);
          const details = Object.keys(e.errors).map((k) => (k === "base" ? "" : k + " ") + e.errors[k].join(", "));
          setMessage(details.length ? details.join(". ") : e.message);
        },
      );
  };

  return (
    <div>
      <div className="toolbar">
        <h1 className="toolbar__title">Import a recipe</h1>
      </div>
      <p className="muted">
        Give it a recipe in any shape: pasted text, a voice memo, photos of a cookbook page or a handwritten card, or a
        mix. The AI turns it into a draft that you check before saving.
      </p>

      <section className="card">
        <h2>Text</h2>
        <textarea className="input" rows={6} value={text} placeholder="Paste or type the recipe, in any form"
          onChange={(e) => setText(e.target.value)} />
      </section>

      <section className="card">
        <h2>Voice memo</h2>
        <Recorder value={recording} onChange={setRecording} />
      </section>

      <section className="card">
        <h2>Photos</h2>
        {photos.length > 0 && (
          <div className="pickedphotos">
            {photos.map((p, n) => (
              <div key={p.url} className="pickedphotos__item" style={{ backgroundImage: "url(" + p.url + ")" }}>
                <button type="button" className="pickedphotos__remove" aria-label="Remove photo" onClick={() => removePhoto(n)}>
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
        {photos.length < MAX_PHOTOS && (
          <button type="button" className="btn btn--small btn--ghost" onClick={() => fileInput.current && fileInput.current.click()}>
            📷 Add photos
          </button>
        )}
        <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
        <p className="small muted">Pages in order, up to {MAX_PHOTOS}. A photo of the dish can become the cover later.</p>
      </section>

      {message && <p className="error">{message}</p>}
      <button type="button" className="btn btn--block" disabled={empty || progress !== null} onClick={submit}>
        {progress === null ? "Make a draft" : progress < 100 ? "Sending… " + progress + "%" : "Sending…"}
      </button>

      {imports && imports.length > 0 && (
        <section className="card">
          <h2>Not saved yet</h2>
          {imports.map((imp) => (
            <a key={imp.id} className="importrow" href={"#/imports/" + imp.id}>
              <span className="importrow__label">{importLabel(imp)}</span>
              <span className={"badge badge--" + imp.status}>{statusLabel(imp.status)}</span>
            </a>
          ))}
        </section>
      )}
    </div>
  );
}
