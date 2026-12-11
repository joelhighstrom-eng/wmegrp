import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["application/pdf", "image/jpeg", "image/png"];
const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

export async function POST(req: Request) {
  const f = await req.formData();

  const data = {
    full_name: str(f.get("fullName")),
    email: str(f.get("email")),
    phone: str(f.get("phone")),
    country: str(f.get("country")),
    membership_username: str(f.get("membershipUsername")),
    membership_holder_id: str(f.get("holderId")),
    membership_number: str(f.get("membershipNumber")),
    processing_option: str(f.get("processingOption")),
    option_b_consent: str(f.get("optionBConsent")) === "true",
    rating: Number(str(f.get("rating"))),
  };

  const missing = Object.entries(data).some(
    ([k, v]) => k !== "option_b_consent" && k !== "rating" && !v
  );
  if (missing || !/^\S+@\S+\.\S+$/.test(data.email))
    return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
  if (!["A", "B"].includes(data.processing_option))
    return NextResponse.json({ error: "Select a processing option." }, { status: 400 });
  if (data.processing_option === "B" && !data.option_b_consent)
    return NextResponse.json({ error: "Option B requires your agreement to the alternative processing style." }, { status: 400 });
  if (!(data.rating >= 1 && data.rating <= 10))
    return NextResponse.json({ error: "Select a rating from 1 to 10." }, { status: 400 });

  const sb = supabaseAdmin();
  const reference = `WME-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`;

  let upload_path: string | null = null;
  let upload_name: string | null = null;
  const file = f.get("upload");
  if (file instanceof File && file.size > 0) {
    if (!ALLOWED.includes(file.type) || file.size > MAX_BYTES)
      return NextResponse.json({ error: "Upload a PDF, JPG or PNG under 5 MB." }, { status: 400 });
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    upload_path = `${reference}/${safe}`;
    upload_name = file.name;
    const { error } = await sb.storage
      .from("membership-uploads")
      .upload(upload_path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    if (error) return NextResponse.json({ error: "File upload failed. Try again." }, { status: 500 });
  }

  const { error } = await sb
    .from("membership_submissions")
    .insert({ ...data, reference, upload_path, upload_name });
  if (error) return NextResponse.json({ error: "Could not save your submission. Try again." }, { status: 500 });

  // Confirmation email via Resend (skipped if no key is configured)
  if (process.env.RESEND_API_KEY) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: data.email,
        subject: `Submission received – ${reference}`,
        html: `<p>Hello ${data.full_name},</p><p>Your information has been successfully submitted.</p>
               <p><strong>Reference Number:</strong> ${reference}<br/><strong>Status:</strong> Received</p>
               <p>Wole Marvel Entertainment</p>`,
      }),
    }).catch(() => {});
  }

  return NextResponse.json({ reference, status: "Received", email: data.email });
}
