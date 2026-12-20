import { useEffect, useState } from "react";
import { api, ApiError, RecipeImport } from "../api";
import { navigate } from "../router";

const POLL_MS = 2000;

interface Step {
  label: string;
  state: "done" | "now" | "later";
}

function steps(imp: RecipeImport): Step[] {
  const order = ["queued", "transcribing", "extracting", "ready"];
  // A failed import stops at the step it was on; retrying starts at "queued" again.
  const at = imp.status === "failed" ? (imp.transcript ? 2 : imp.audio ? 1 : 2) : order.indexOf(imp.status);
  const list: { label: string; index: number }[] = [{ label: "Sent", index: 0 }];
  if (imp.audio) list.push({ label: "Listening to the voice memo", index: 1 });
  list.push({ label: imp.photos.length ? "Reading the text and photos" : "Reading the recipe", index: 2 });
  list.push({ label: "Draft ready", index: 3 });

  return list.map((s) => ({
    label: s.label,
    state: s.index === 0 || s.index < at || (s.index === 3 && at === 3) ? "done" : s.index === at ? "now" : "later",
  }));
}

function detail(imp: RecipeImport): string {
  if (imp.ai_job_status === "running") {
    return imp.status === "transcribing"
      ? "Writing down what you said. Long memos take a few minutes."
      : "The AI is writing the recipe. This can take a few minutes.";
  }
  if (imp.ai_queue_position && imp.ai_queue_position > 1) {
    return "Waiting for the AI: " + (imp.ai_queue_position - 1) + " job" + (imp.ai_queue_position > 2 ? "s" : "") + " ahead.";
  }
  if (imp.ai_queue_position === 1) return "Next in line for the AI.";
  return "Starting…";
}

/** Shows an import while the AI works on it, and opens the editor when the draft is ready. */
export default function ImportPage({ id }: { id: number }) {
  const [imp, setImp] = useState<RecipeImport | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let timer: number | null = null;
    let stopped = false;

    const load = () => {
      api.import(id).then(
        (loaded) => {
          if (stopped) return;
          if (loaded.status === "ready") return window.location.replace("#/imports/" + id + "/edit");
          setImp(loaded);
          setMessage(null);
          if (loaded.status !== "failed" && loaded.status !== "saved") timer = window.setTimeout(load, POLL_MS);
        },
        (e: ApiError) => {
          if (stopped) return;
          setMessage(e.message);
          // Keep trying through a short network hiccup.
          timer = window.setTimeout(load, POLL_MS * 3);
        },
      );
    };

    load();
    return () => {
      stopped = true;
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [id]);

  if (!imp) return <p className={message ? "error" : "muted"}>{message || "Loading…"}</p>;

  const discard = () => {
    if (!window.confirm(imp.status === "failed" ? "Discard this import?" : "Stop and discard this import?")) return;
    setBusy(true);
    api.deleteImport(imp.id).then(
      () => window.location.replace("#/imports"),
      (e: ApiError) => {
        setBusy(false);
        setMessage(e.message);
      },
    );
  };

  const retry = () => {
    setBusy(true);
    api.retryImport(imp.id).then(
      // Reloading the route starts polling again.
      () => window.location.reload(),
      (e: ApiError) => {
        setBusy(false);
        setMessage(e.message);
      },
    );
  };

  return (
    <div>
      <div className="toolbar">
        <h1 className="toolbar__title">{imp.status === "failed" ? "Import failed" : "Making a draft"}</h1>
      </div>

      <section className="card">
        <ol className="steps">
          {steps(imp).map((s) => (
            <li key={s.label} className={"steps__item steps__item--" + s.state}>
              <span className="steps__mark">{s.state === "done" ? "✓" : s.state === "now" ? "•" : ""}</span>
              {s.label}
            </li>
          ))}
        </ol>
        {imp.status !== "failed" && imp.status !== "saved" && <p className="muted">{detail(imp)}</p>}
        {imp.status !== "failed" && imp.status !== "saved" && (
          <p className="small muted">You can leave this page; the import carries on and waits under Import.</p>
        )}
        {imp.status === "failed" && <p className="error">{imp.error || "Something went wrong."}</p>}
        {imp.status === "saved" && imp.recipe_id && (
          <button type="button" className="btn" onClick={() => navigate("/recipes/" + imp.recipe_id)}>Open the recipe</button>
        )}
      </section>

      <section className="card">
        <h2>What you gave</h2>
        {imp.text_input && <p className="sourcetext">{imp.text_input}</p>}
        {imp.audio && <p>🎙️ {imp.audio.filename}</p>}
        {imp.transcript && (
          <div>
            <p className="cardlabel">Voice memo, as heard</p>
            <p className="sourcetext">{imp.transcript}</p>
          </div>
        )}
        {imp.photos.length > 0 && (
          <div className="photostrip">
            {imp.photos.map((p) => (
              <div key={p.id} className="photostrip__item">
                <img src={p.urls.thumb} alt="" />
              </div>
            ))}
          </div>
        )}
      </section>

      {message && <p className="error">{message}</p>}
      <div className="row">
        <button type="button" className="btn btn--ghost row__item" onClick={() => navigate("/imports")}>Back</button>
        {imp.status === "failed" && (
          <button type="button" className="btn row__item" disabled={busy} onClick={retry}>Try again</button>
        )}
      </div>
      {imp.status !== "saved" && (
        <button type="button" className="btn btn--block btn--danger-ghost" disabled={busy} onClick={discard}>
          {imp.status === "failed" ? "Discard" : "Stop and discard"}
        </button>
      )}
    </div>
  );
}
