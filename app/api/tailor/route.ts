import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { TAILOR_SYSTEM, parseTailor } from "@/lib/tailor/prompt";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_CHARS = 30000;

function passcodeOk(given: string | null): boolean {
  const expected = process.env.TAILOR_PASSCODE;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!passcodeOk(req.headers.get("x-tailor-passcode"))) {
    return NextResponse.json({ error: "Passcode not accepted." }, { status: 401 });
  }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "Tailor is not configured yet." }, { status: 503 });
  }

  let body: { resume?: string; announcement?: string; notes?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const resume = (body.resume ?? "").trim();
  const announcement = (body.announcement ?? "").trim();
  const notes = (body.notes ?? "").trim();
  if (!resume || !announcement) {
    return NextResponse.json({ error: "Paste both the resume and the announcement." }, { status: 400 });
  }
  if (resume.length + announcement.length + notes.length > MAX_CHARS * 2) {
    return NextResponse.json({ error: "Too long. Trim the announcement to duties and qualifications." }, { status: 413 });
  }

  const user = `RESUME:\n${resume}\n\nAPPLICANT NOTES (facts they confirmed):\n${notes || "(none)"}\n\nJOB ANNOUNCEMENT:\n${announcement}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.TAILOR_MODEL || "claude-sonnet-5-5",
      max_tokens: 6000,
      system: TAILOR_SYSTEM,
      messages: [{ role: "user", content: user }],
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "The tailoring service did not respond. Try again." }, { status: 502 });
  }
  const data = await res.json();
  const text: string = (data.content ?? [])
    .filter((c: { type: string }) => c.type === "text")
    .map((c: { text: string }) => c.text)
    .join("");
  const result = parseTailor(text);
  if (!result) {
    return NextResponse.json({ error: "Could not read the draft. Try again." }, { status: 502 });
  }
  // Nothing is stored. Resume text lives only in this request.
  return NextResponse.json({ result });
}
