"use client";

import { useState } from "react";
import "./membership.css";

type Result = { reference: string; status: string; email: string };

const MAX_BYTES = 2 * 1024 * 1024;

// Shrinks phone photos in the browser so two images fit within Vercel's request limit.
async function prepare(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
    if (blob) return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {}
  return file;
}

function ImageField({ title, file, onPick }: { title: string; file: File | null; onPick: (f: File | null) => void }) {
  return (
    <div>
      <h3>{title} <span style={{ color: "var(--err)" }}>*</span></h3>
      <label className="drop">
        <b>{file ? file.name : "Choose an image"}</b><br />
        JPG, PNG or WebP
        <input type="file" accept="image/*" hidden onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
      </label>
    </div>
  );
}

export default function MembershipForm() {
  const [option, setOption] = useState<"A" | "B" | "">("");
  const [consent, setConsent] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "EUR" | "">("");
  const [rating, setRating] = useState(0);
  const [card, setCard] = useState<File | null>(null);
  const [referral, setReferral] = useState<File | null>(null);
  const [confirmAccurate, setConfirmAccurate] = useState(false);
  const [confirmFees, setConfirmFees] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);

    if (!option) return setError("Select a processing option.");
    if (option === "B" && !consent)
      return setError("Option B requires your agreement to the alternative processing style.");
    if (!currency) return setError("Select USD or EUR.");
    if (!/^\d+(\.\d+)?$/.test(String(fd.get("choiceNumber") ?? "").trim()))
      return setError("Enter your number of choice using digits only.");
    if (!card || !referral) return setError("Upload both the membership card image and the referral image.");
    if (!rating) return setError("Rate Wole Marvel Entertainment from 1 to 10.");
    if (!confirmAccurate || !confirmFees) return setError("Tick both final confirmations to submit.");

    setBusy(true);
    try {
      const [cardOut, refOut] = await Promise.all([prepare(card), prepare(referral)]);
      if (cardOut.size > MAX_BYTES || refOut.size > MAX_BYTES)
        throw new Error("Each image must be under 2 MB. Choose a smaller image.");

      fd.set("processingOption", option);
      fd.set("optionBConsent", String(consent));
      fd.set("currency", currency);
      fd.set("rating", String(rating));
      fd.set("confirmAccurate", String(confirmAccurate));
      fd.set("confirmFees", String(confirmFees));
      fd.set("cardImage", cardOut);
      fd.set("referralImage", refOut);

      const res = await fetch("/api/submit", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong. Try again.");
      setResult(json);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wme">
      <header className="wme-head">
        <div>
          <h1>Membership Submission</h1>
          <p>Wole Marvel Entertainment. Complete the form below and choose how you would like your request processed.</p>
        </div>
      </header>

      <div className="wme-wrap">
        {result ? (
          <section className="wme-sec done" aria-live="polite">
            <h2>Submission received</h2>
            <p>Your information has been successfully submitted.</p>
            <dl>
              <dt>Reference number</dt><dd>{result.reference}</dd>
              <dt>Submission status</dt><dd>{result.status}</dd>
              <dt>Confirmation email</dt><dd>Sent to {result.email}</dd>
            </dl>
          </section>
        ) : (
          <form onSubmit={onSubmit}>
            <section className="wme-sec">
              <h2>Recipient information</h2>
              <div className="wme-grid">
                <label className="f">Full name <span>*</span><input type="text" name="fullName" required autoComplete="name" /></label>
                <label className="f">Email address <span>*</span><input type="email" name="email" required autoComplete="email" /></label>
                <label className="f">Phone number <span>*</span><input type="tel" name="phone" required autoComplete="tel" /></label>
                <label className="f">Country of residence <span>*</span><input type="text" name="country" required autoComplete="country-name" /></label>
              </div>
            </section>

            <section className="wme-sec">
              <h2>Membership details</h2>
              <div className="wme-grid">
                <label className="f">Membership username <span>*</span><input type="text" name="membershipUsername" required /></label>
                <label className="f">Membership holder&rsquo;s ID <span>*</span><input type="text" name="holderId" required /></label>
                <label className="f">Membership number (MN) <span>*</span><input type="text" name="membershipNumber" required /></label>
              </div>
            </section>

            <section className="wme-sec">
              <h2>Preferred processing arrangement</h2>
              <label className={`opt ${option === "A" ? "on" : ""}`}>
                <strong><input type="radio" name="opt" checked={option === "A"} onChange={() => setOption("A")} />Option A: WMEGRP (primary business account)</strong>
                <ul>
                  <li>Standard bank transfer processing.</li>
                  <li>Processing scheduled for Monday, subject to banking hours.</li>
                  <li>No alternative processing.</li>
                </ul>
              </label>
              <label className={`opt ${option === "B" ? "on" : ""}`}>
                <strong><input type="radio" name="opt" checked={option === "B"} onChange={() => setOption("B")} />Option B: WME (secondary account)</strong>
                <ul>
                  <li>Alternative refund processing arrangement.</li>
                  <li>Immediate processing, subject to confirmation.</li>
                  <li>Additional processing system.</li>
                </ul>
              </label>
              {option === "B" && (
                <label className="consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  I understand and voluntarily agree to the alternative processing style if I select Option B.
                </label>
              )}
            </section>

            <section className="wme-sec">
              <h2>Membership card information</h2>
              <div className="f" style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Your membership currency <span style={{ color: "var(--err)" }}>*</span></div>
              <div className="cur" role="radiogroup" aria-label="Membership currency">
                {(["USD", "EUR"] as const).map((c) => (
                  <label key={c} className={`opt ${currency === c ? "on" : ""}`}>
                    <input type="radio" name="cur" checked={currency === c} onChange={() => setCurrency(c)} />{c}
                  </label>
                ))}
              </div>
              <label className="f">Enter the number of choice <span>*</span>
                <input type="text" name="choiceNumber" inputMode="decimal" required placeholder="Enter the number" />
              </label>
            </section>

            <section className="wme-sec">
              <h2>Supporting documents</h2>
              <div className="docs">
                <ImageField title="Upload membership card image" file={card} onPick={setCard} />
                <ImageField title="Upload the referral image" file={referral} onPick={setReferral} />
              </div>
              <p className="hint">Photos are resized automatically before upload.</p>
            </section>

            <section className="wme-sec">
              <h2>Rate Wole Marvel Entertainment</h2>
              <div className="rate" role="radiogroup" aria-label="Rating from 1 to 10">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <button type="button" key={n} role="radio" aria-checked={rating === n}
                    className={rating === n ? "on" : ""} onClick={() => setRating(n)}>{n}</button>
                ))}
              </div>
              <div className="rate-l"><span>Poor</span><span>Excellent</span></div>
            </section>

            <section className="wme-sec">
              <h2>Final confirmation</h2>
              <label className="chk">
                <input type="checkbox" checked={confirmAccurate} onChange={(e) => setConfirmAccurate(e.target.checked)} />
                I confirm that the information submitted is accurate.
              </label>
              <label className="chk">
                <input type="checkbox" checked={confirmFees} onChange={(e) => setConfirmFees(e.target.checked)} />
                I acknowledge that my selected refund processing arrangement and any applicable fees have been explained to me.
              </label>
            </section>

            {error && <p className="err" role="alert">{error}</p>}
            <button className="go" disabled={busy}>{busy ? "Submitting…" : "Submit membership form"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
