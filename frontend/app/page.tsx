"use client";
import { useState, useEffect } from "react";
import {
  Layers,
  Sun,
  Moon,
  ArrowUp,
  FileText,
  UploadCloud,
  Quote,
} from "lucide-react";

const api = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:18123";
type Result = { answer: string; context: string[] };
export default function Home() {
  const [dark, setDark] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  useEffect(
    () => setDark(matchMedia("(prefers-color-scheme: dark)").matches),
    [],
  );
  async function request(file?: File) {
    if (busy) return;
    setError("");
    setResult(null);
    if (
      file &&
      (!/\.(md|pdf|txt)$/i.test(file.name) || file.size > 5242880 || !file.size)
    ) {
      setError("Choose a non-empty PDF, TXT or MD file up to 5 MB.");
      return;
    }
    setBusy(file ? "Indexing document…" : "Searching documents…");
    try {
      const form = new FormData();
      if (file) form.append("file", file);
      const res = await fetch(api + (file ? "/upload" : "/query"), {
        method: "POST",
        ...(file
          ? { body: form }
          : {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ query: question }),
            }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Request failed. Check your document or question.",
        );
      if (file) setFiles((prev) => [...prev, data.filename]);
      else setResult(data);
    } catch (e) {
      setError(
        e instanceof Error &&
          !(e instanceof TypeError || e instanceof SyntaxError)
          ? e.message
          : "Cannot reach the API. Check the local server.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <div className={dark ? "shell dark" : "shell"}>
      <header>
        <Layers size={27} /> Ask My Docs{" "}
        <button aria-label="Toggle theme" onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      <main>
        <aside>
          <h2>Documents</h2>
          <label>
            <UploadCloud size={30} />
            Choose a file<small>PDF, TXT or MD · Up to 5 MB</small>
            <input
              aria-label="Upload document"
              disabled={!!busy}
              type="file"
              accept=".pdf,.txt,.md"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) request(file);
                e.target.value = "";
              }}
            />
          </label>
          {files.map((name, i) => (
            <article key={i}>
              <FileText size={18} />
              {name}
            </article>
          ))}
          <p>
            Files stay in this server’s memory until restart. Questions and
            matching passages go to Azure OpenAI.
          </p>
        </aside>
        <section>
          <small>DOCUMENT Q&A</small>
          <h1>Ask your documents</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              request();
            }}
          >
            <input
              maxLength={2000}
              aria-label="Question"
              placeholder="What would you like to know?"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setResult(null);
              }}
              disabled={!!busy}
            />
            <button aria-label="Ask" disabled={!question.trim() || !!busy}>
              <ArrowUp />
            </button>
          </form>
          <div role="status">{busy || error}</div>
          {result ? (
            <>
              <h2>
                <Quote size={19} />
                Answer
              </h2>
              <div className="answer">{result.answer}</div>
              <details>
                <summary>Matching passages ({result.context.length})</summary>
                {result.context.map((text, i) => (
                  <blockquote key={i}>{text}</blockquote>
                ))}
              </details>
            </>
          ) : (
            !busy &&
            !error && (
              <p>
                {files.length
                  ? "Your document is ready. Ask a question above."
                  : "Upload a document to get started."}
              </p>
            )
          )}
        </section>
      </main>
    </div>
  );
}
