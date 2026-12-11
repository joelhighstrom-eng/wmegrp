import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

// Vercel functions accept ~4.5 MB per request, so two images must stay under that.
const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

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
    currency: str(f.get("currency")),
    choice_number: str(f.get("choiceNumber")),
    rating: Number(str(f.get("rating"))),
    confirm_accurate: str(f.get("confirmAccurate")) === "true",
    confirm_fees: str(f.get("confirmFees")) === "true",
  };

  const required = [
    data.full_name, data.email, data.phone, data.country,
    data.membership_username, data.membership_holder_id, data.membership_number,
  ];
  if (required.some((v) => !v) || !/^\S+@\S+\.\S+$/.test(data.email))
    return fail("Please complete all required fields.");
  if (!["A", "B"].includes(data.processing_option)) return fail("Select a processing option.");
  if (data.processing_option === "B" && !data.option_b_consent)
    return fail("Option B requires your agreement to the alternative processing style.");
  if (!["USD", "EUR"].includes(data.currency)) return fail("Select USD or EUR.");
  if (!/^\d+(\.\d+)?$/.test(data.choice_number)) return fail("Enter your number of choice using digits only.");
  if (!(data.rating >= 1 && data.rating <= 10)) return fail("Select a rating from 1 to 10.");
  if (!data.confirm_accurate || !data.confirm_fees) return fail("Both final confirmations are required.");

  const card = f.get("cardImage");
  const referral = f.get("referralImage");
  for (const [label, file] of [["membership card", card], ["referral", referral]] as const) {
    if (!(file instanceof File) || file.size === 0) return fail(`Upload the ${label} image.`);
    if (!ALLOWED.includes(file.type) || file.size > MAX_BYTES)
      return fail(`The ${label} image must be a JPG, PNG or WebP under 2 MB.`);
  }

  const sb = supabaseAdmin();
  const reference = `WME-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`;

  async function store(prefix: string, file: File) {
    const path = `${reference}/${prefix}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await sb.storage
      .from("membership-uploads")
      .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    return error ? null : path;
  }

  const cardPath = await store("card", card as File);
  const referralPath = await store("referral", referral as File);
  if (!cardPath || !referralPath) return fail("Image upload failed. Check that the membership-uploads bucket exists in Supabase.", 500);

  const { error } = await sb.from("membership_submissions").insert({
    ...data,
    reference,
    card_image_path: cardPath,
    card_image_name: (card as File).name,
    referral_image_path: referralPath,
    referral_image_name: (referral as File).name,
  });
  if (error) {
    console.error("Insert failed:", error);
    return fail(`Could not save your submission. (${error.message})`, 500);
  }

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
