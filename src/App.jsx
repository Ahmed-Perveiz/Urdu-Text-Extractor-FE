import { useRef, useState } from "react";
import "./App.css";

// Where the FastAPI backend is running.
const API_URL = "http://localhost:8000";

const ACCEPTED = ".pdf,.png,.jpg,.jpeg,.webp,.bmp,.tif,.tiff";

// Friendly labels for how the text was extracted.
const METHOD_LABEL = {
  digital: "Read directly from PDF text (no OCR needed)",
  ocr: "Extracted with OCR (image / scan)",
  mixed: "Mixed — some pages read directly, some via OCR",
};

export default function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef(null);

  function pickFile(f) {
    if (!f) return;
    setFile(f);
    setResult(null);
    setError("");
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  }

  async function extract() {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch(`${API_URL}/extract`, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Extraction failed.");
      }
      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function copyText() {
    if (!result?.text) return;
    await navigator.clipboard.writeText(result.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function downloadText() {
    if (!result?.text) return;
    const blob = new Blob([result.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const base = (result.filename || "urdu").replace(/\.[^.]+$/, "");
    a.download = `${base}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <header className="header">
        <h1>Urdu Text Extractor</h1>
        <p>Upload a PDF or image and get the Urdu text out — copy or download it.</p>
      </header>

      <div
        className={`dropzone ${dragging ? "dropzone--active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          hidden
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
        {file ? (
          <div className="file-chosen">
            <span className="file-name">📄 {file.name}</span>
            <span className="file-hint">Click to choose a different file</span>
          </div>
        ) : (
          <div className="drop-hint">
            <div className="drop-icon">⬆️</div>
            <div>
              <strong>Drag &amp; drop</strong> a file here, or click to browse
            </div>
            <div className="drop-sub">PDF, PNG, JPG, WEBP, TIFF · up to 25 MB</div>
          </div>
        )}
      </div>

      <button className="extract-btn" onClick={extract} disabled={!file || loading}>
        {loading ? "Extracting…" : "Extract Urdu Text"}
      </button>

      {error && <div className="error">⚠️ {error}</div>}

      {result && (
        <section className="result">
          <div className="result-bar">
            <span className="badge">{METHOD_LABEL[result.method] || result.method}</span>
            <span className="count">{result.chars} characters</span>
          </div>

          <textarea className="result-text" dir="rtl" value={result.text} readOnly />

          <div className="actions">
            <button onClick={copyText}>{copied ? "✅ Copied!" : "Copy text"}</button>
            <button onClick={downloadText}>Download .txt</button>
          </div>
        </section>
      )}

      <footer className="footer">Vision AI OCR · reads handwritten &amp; scanned Urdu</footer>
    </div>
  );
}
