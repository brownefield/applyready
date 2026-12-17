"use client";

import { useState } from "react";
import type { TailorResult } from "@/lib/tailor/prompt";

const label = "text-[11px] font-semibold uppercase tracking-[0.14em] text-muted";
const card = "rounded-card border border-line bg-white px-5 py-5";

function toText(r: TailorResult): string {
  const lines: string[] = [];
  lines.push(r.header.name, r.header.contact, r.header.status, "");
  lines.push("PROFESSIONAL SUMMARY", r.summary, "");
  if (r.skills.length) lines.push("SKILLS", ...r.skills.map((s) => `- ${s}`), "");
  lines.push("WORK EXPERIENCE");
  r.experience.forEach((e) => {
    lines.push(e.title, e.employer, [e.dates, e.hours].filter(Boolean).join(" · "));
    if (e.extra) lines.push(e.extra);
    e.bullets.forEach((b) => lines.push(`- ${b}`));
    lines.push("");
  });
  if (r.education.length) lines.push("EDUCATION", ...r.education, "");
  if (r.training.length) lines.push("TRAINING AND CERTIFICATIONS", ...r.training.map((t) => `- ${t}`), "");
  if (r.references.length) lines.push("REFERENCES", ...r.references);
  return lines.join("\n");
}

export default function TailorPage() {
  const [passcode, setPasscode] = useState("");
  const [resume, setResume] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TailorResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function run() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "content-type": "application/json", "x-tailor-passcode": passcode },
        body: JSON.stringify({ resume, announcement, notes }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Something went wrong.");
      else setResult(data.result);
    } catch {
      setError("Could not reach the service.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!result) return;
    await navigator.clipboard.writeText(toText(result));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 flex flex-col gap-6">
      <div>
        <p className={label}>Generate · Private</p>
        <h1 className="font-serif text-4xl text-ink mt-1">Tailor a resume to one job</h1>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          Paste the resume and the announcement. You get a list of facts to fill in and a draft
          that uses only what is true. Nothing is saved.
        </p>
      </div>

      <section className={`${card} flex flex-col gap-4`}>
        <div>
          <p className={label}>Passcode</p>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            className="mt-1 w-full rounded-card border border-line px-3 py-2 text-sm"
          />
        </div>
        <div>
          <p className={label}>Resume</p>
          <textarea
            value={resume}
            onChange={(e) => setResume(e.target.value)}
            rows={10}
            placeholder="Paste the current resume text."
            className="mt-1 w-full rounded-card border border-line px-3 py-2 text-sm"
          />
        </div>
        <div>
          <p className={label}>Job announcement</p>
          <textarea
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            rows={10}
            placeholder="Paste from Duties through Qualifications and How to apply."
            className="mt-1 w-full rounded-card border border-line px-3 py-2 text-sm"
          />
        </div>
        <div>
          <p className={label}>Confirmed facts (optional)</p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Dates, hours per week, training, anything the applicant confirmed."
            className="mt-1 w-full rounded-card border border-line px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={run}
          disabled={busy || !passcode || !resume || !announcement}
          className="self-start rounded-full bg-navy text-white px-5 py-2 text-sm font-medium disabled:opacity-40"
        >
          {busy ? "Working…" : "Tailor it"}
        </button>
        {error && <p className="text-sm text-red-700">{error}</p>}
      </section>

      {result && (
        <>
          <section className={`${card} border-l-4 border-l-amber`}>
            <p className={label}>Fill in before applying</p>
            <h2 className="font-serif text-2xl mt-1">{result.jobTitle}</h2>
            {result.closing && <p className="text-sm mt-1"><strong>Closes:</strong> {result.closing}</p>}
            <p className="text-sm mt-1"><strong>Length:</strong> {result.pageGuidance}</p>
            <p className="text-sm mt-1"><strong>Grade:</strong> {result.gradeNote}</p>
            <ul className="mt-3 flex flex-col gap-1.5 text-sm">
              {result.missing.map((m, i) => (
                <li key={i} className="flex gap-2"><span className="text-amber">☐</span>{m}</li>
              ))}
            </ul>
          </section>

          <section className={card}>
            <div className="flex items-center justify-between">
              <p className={label}>Draft resume</p>
              <button
                onClick={copy}
                className="rounded-full border border-navy px-4 py-1.5 text-xs font-medium"
              >
                {copied ? "Copied" : "Copy as text"}
              </button>
            </div>
            <h3 className="font-serif text-2xl mt-3">{result.header.name}</h3>
            <p className="text-sm text-muted">{result.header.contact}</p>
            <p className="text-sm text-muted">{result.header.status}</p>
            <p className={`${label} mt-5`}>Summary</p>
            <p className="text-sm mt-1 leading-relaxed">{result.summary}</p>
            {result.skills.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm">
                {result.skills.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            )}
            <p className={`${label} mt-5`}>Experience</p>
            {result.experience.map((e, i) => (
              <div key={i} className="mt-3 border-l-4 border-l-navy pl-3">
                <p className="font-semibold text-sm">{e.title}</p>
                <p className="text-sm">{e.employer}</p>
                <p className="text-xs text-muted">{[e.dates, e.hours].filter(Boolean).join(" · ")}</p>
                {e.extra && <p className="text-xs text-muted">{e.extra}</p>}
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {e.bullets.map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              </div>
            ))}
            {[["Education", result.education], ["Training", result.training], ["References", result.references]].map(
              ([title, items]) =>
                (items as string[]).length > 0 && (
                  <div key={title as string}>
                    <p className={`${label} mt-5`}>{title as string}</p>
                    <ul className="mt-1 text-sm">
                      {(items as string[]).map((x, i) => <li key={i}>{x}</li>)}
                    </ul>
                  </div>
                )
            )}
          </section>

          {result.warnings.length > 0 && (
            <section className={`${card} border-l-4 border-l-red-700`}>
              <p className={label}>Check before submitting</p>
              <ul className="mt-2 list-disc pl-5 text-sm">
                {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
