import { useEffect, useRef, useState } from "react";

export interface Recording {
  blob: Blob;
  name: string;
}

interface Props {
  value: Recording | null;
  onChange: (value: Recording | null) => void;
}

const MAX_SECONDS = 15 * 60;

// Recording in the page needs MediaRecorder (not in the Android 4.4 browser) and a secure
// page: HTTPS or localhost. Over plain http://192.168..., phones refuse the microphone, so a
// recording made in another app (e.g. Voice Memos) can be chosen instead.
function canRecord(): boolean {
  const w = window as any;
  const devices = (navigator as any).mediaDevices; // missing on old browsers and on plain-HTTP pages
  return !!(devices && devices.getUserMedia && w.MediaRecorder && w.isSecureContext);
}

function pickType(): string | undefined {
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  const recorder = (window as any).MediaRecorder;
  for (let n = 0; n < types.length; n++) {
    if (recorder.isTypeSupported && recorder.isTypeSupported(types[n])) return types[n];
  }
  return undefined;
}

function extension(type: string): string {
  if (type.indexOf("mp4") >= 0) return "m4a";
  if (type.indexOf("ogg") >= 0) return "ogg";
  return "webm";
}

function clock(seconds: number): string {
  const rest = seconds % 60;
  return Math.floor(seconds / 60) + ":" + (rest < 10 ? "0" : "") + rest;
}

function sizeLabel(bytes: number): string {
  return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB";
}

/** Records a voice memo in the page, or takes a recording file. */
export default function Recorder({ value, onChange }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const recorder = useRef<any>(null);
  const timer = useRef<number | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playUrl, setPlayUrl] = useState<string | null>(null);

  // A URL to play the recording back; freed when it changes.
  useEffect(() => {
    if (!value || !window.URL) return undefined;
    const url = URL.createObjectURL(value.blob);
    setPlayUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      setPlayUrl(null);
    };
  }, [value]);

  // Stop the microphone when leaving the page mid-recording.
  useEffect(() => () => stop(true), []);

  function stop(discard?: boolean) {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    const r = recorder.current;
    if (r && r.state !== "inactive") {
      if (discard) r.ondataavailable = null;
      r.stop();
    }
  }

  const start = () => {
    setError(null);
    navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (stream) => {
        const chunks: Blob[] = [];
        const type = pickType();
        const r = new (window as any).MediaRecorder(stream, type ? { mimeType: type } : undefined);
        recorder.current = r;
        r.ondataavailable = (e: any) => e.data && e.data.size && chunks.push(e.data);
        r.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          recorder.current = null;
          setSeconds(null);
          if (chunks.length) {
            const blobType = r.mimeType || type || "audio/webm";
            const blob = new Blob(chunks, { type: blobType.split(";")[0] });
            onChange({ blob, name: "recording." + extension(blobType) });
          }
        };
        r.start(1000);
        const started = Date.now();
        setSeconds(0);
        timer.current = window.setInterval(() => {
          const s = Math.floor((Date.now() - started) / 1000);
          setSeconds(s);
          if (s >= MAX_SECONDS) stop();
        }, 500);
      },
      () => setError("The microphone is not available. Allow it in the browser, or choose a recording instead."),
    );
  };

  const choose = (files: FileList | null) => {
    if (files && files.length) onChange({ blob: files[0], name: files[0].name || "recording" });
    if (fileInput.current) fileInput.current.value = "";
  };

  if (seconds !== null) {
    return (
      <div className="recorder">
        <p className="recorder__live">
          <span className="recorder__dot" /> Recording {clock(seconds)}
        </p>
        <button type="button" className="btn btn--block" onClick={() => stop()}>Stop</button>
        <p className="small muted">Speak the recipe as you would tell it. Up to {MAX_SECONDS / 60} minutes.</p>
      </div>
    );
  }

  return (
    <div className="recorder">
      {value ? (
        <div>
          <p>
            🎙️ {value.name} <span className="muted small">({sizeLabel(value.blob.size)})</span>
          </p>
          {playUrl && <audio className="recorder__audio" controls src={playUrl} />}
          <button type="button" className="linkbtn linkbtn--danger" onClick={() => onChange(null)}>Remove recording</button>
        </div>
      ) : (
        <div>
          {canRecord() && (
            <button type="button" className="btn btn--small" onClick={start}>🎙️ Record</button>
          )}{" "}
          <button type="button" className="btn btn--small btn--ghost" onClick={() => fileInput.current && fileInput.current.click()}>
            Choose a recording
          </button>
          {!canRecord() && (
            <p className="small muted">
              This browser can't record here; record in another app (e.g. Voice Memos) and choose the file.
            </p>
          )}
        </div>
      )}
      {error && <p className="error">{error}</p>}
      <input ref={fileInput} type="file" accept="audio/*,video/webm,video/mp4" className="hidden"
        onChange={(e) => choose(e.target.files)} />
    </div>
  );
}
