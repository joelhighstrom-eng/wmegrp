import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const sb = supabaseAdmin();
  const { data: rows } = await sb
    .from("membership_submissions")
    .select("*")
    .order("created_at", { ascending: false });

  const sign = async (path: string | null) => {
    if (!path) return null;
    const { data } = await sb.storage.from("membership-uploads").createSignedUrl(path, 3600);
    return data?.signedUrl ?? null;
  };

  const items = await Promise.all(
    (rows ?? []).map(async (r) => ({
      ...r,
      cardUrl: await sign(r.card_image_path),
      referralUrl: await sign(r.referral_image_path),
    }))
  );

  const td = { padding: "10px 12px" } as const;
  const sub = { color: "#6b7089" } as const;

  return (
    <main style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 20px", fontFamily: "system-ui, sans-serif", color: "#1b1f3b" }}>
      <h1 style={{ fontSize: 26, marginBottom: 4 }}>Membership submissions</h1>
      <p style={{ ...sub, marginBottom: 24 }}>{items.length} total, newest first</p>
      <div style={{ overflowX: "auto", border: "1px solid #e3e5ee", borderRadius: 8 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead>
            <tr style={{ background: "#f3f4f8", textAlign: "left" }}>
              {["Reference", "Submitted", "Name", "Contact", "Membership", "Option", "Card info", "Rating", "Images", "Confirmed"].map((h) => (
                <th key={h} style={{ ...td, whiteSpace: "nowrap" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} style={{ borderTop: "1px solid #e3e5ee", verticalAlign: "top" }}>
                <td style={{ ...td, fontWeight: 600, whiteSpace: "nowrap" }}>{r.reference}</td>
                <td style={{ ...td, whiteSpace: "nowrap" }}>{new Date(r.created_at).toLocaleString()}</td>
                <td style={td}>{r.full_name}<br /><span style={sub}>{r.country}</span></td>
                <td style={td}>{r.email}<br />{r.phone}</td>
                <td style={td}>{r.membership_username}<br />ID: {r.membership_holder_id}<br />MN: {r.membership_number}</td>
                <td style={{ ...td, whiteSpace: "nowrap" }}>
                  {r.processing_option === "A" ? "A – WMEGRP" : "B – WME"}
                  {r.processing_option === "B" && <><br /><span style={sub}>Consent: {r.option_b_consent ? "Yes" : "No"}</span></>}
                </td>
                <td style={{ ...td, whiteSpace: "nowrap" }}>{r.currency ?? "—"}<br />Number: {r.choice_number ?? "—"}</td>
                <td style={td}>{r.rating}/10</td>
                <td style={{ ...td, whiteSpace: "nowrap" }}>
                  {r.cardUrl ? <a href={r.cardUrl} target="_blank" rel="noreferrer">Membership card</a> : "—"}<br />
                  {r.referralUrl ? <a href={r.referralUrl} target="_blank" rel="noreferrer">Referral</a> : "—"}
                </td>
                <td style={td}>
                  Accurate: {r.confirm_accurate ? "Yes" : "No"}<br />Fees explained: {r.confirm_fees ? "Yes" : "No"}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={10} style={{ padding: 24, ...sub }}>No submissions yet. They appear here as soon as someone submits the form.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
