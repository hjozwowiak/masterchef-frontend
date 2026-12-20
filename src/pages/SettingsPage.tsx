import { useState } from "react";
import { api } from "../api";
import { ACCENTS, applyAccent, loadAccentId } from "../theme";
import { useLoad } from "../useLoad";

export default function SettingsPage() {
  const [accent, setAccent] = useState(loadAccentId());
  const health = useLoad(() => api.health(), []);

  return (
    <div>
      <div className="toolbar">
        <h1 className="toolbar__title">Settings</h1>
      </div>
      <section className="card">
        <div className="field">
          Color (saved on this device)
          <div className="swatches">
            {ACCENTS.map((a) => (
              <button key={a.id} type="button" aria-label={a.name}
                className={"swatch" + (accent === a.id ? " swatch--on" : "")}
                style={{ background: a.accent }}
                onClick={() => {
                  applyAccent(a.id);
                  setAccent(a.id);
                }} />
            ))}
          </div>
        </div>
        <p className="small">
          Server:{" "}
          {health.loading && <span className="muted">checking…</span>}
          {health.data && <span className="status--ok">{health.data.status}</span>}
          {health.error && <span className="status--unreachable">{health.error}</span>}
        </p>
      </section>
    </div>
  );
}
