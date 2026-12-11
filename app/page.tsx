"use client";

import { useState } from "react";
import "./membership.css";

type Result = { reference: string; status: string; email: string };

export default function MembershipForm() {
  const [option, setOption] = useState<"A" | "B" | "">("");
  const [consent, setConsent] = useState(false);
  const [rating, setRating] = useState(0);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!option) return setError("Select a processing option.");
    if (option === "B" && !consent)
      return setError("Option B requires your agreement to the alternative processing style.");
    if (!rating) return setError("Rate Wole Marvel Entertainment from 1 to 10.");

    const fd = new FormData(e.currentTarget);
    fd.set("processingOption", option);
    fd.set("optionBConsent", String(consent));
    fd.set("rating", String(rating));

    setBusy(true);
    try {
      const res = await fetch("/api/submit", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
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
          <form onSubmit={onSubmit} noValidate={false}>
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
              <h2>Supporting document</h2>
              <label className="drop">
                <b>{fileName || "Choose a file to upload"}</b><br />
                PDF, JPG or PNG, up to 5 MB
                <input type="file" name="upload" accept=".pdf,.jpg,.jpeg,.png" hidden
                  onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} />
              </label>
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

            {error && <p className="err" role="alert">{error}</p>}
            <button className="go" disabled={busy}>{busy ? "Submitting…" : "Submit membership form"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
