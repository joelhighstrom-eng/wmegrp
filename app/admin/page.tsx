import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const sb = supabaseAdmin();
  const { data: rows } = await sb
    .from("membership_submissions")
    .select("*")
    .order("created_at", { ascending: false });

  const items = await Promise.all(
    (rows ?? []).map(async (r) => {
      let url: string | null = null;
      if (r.upload_path) {
        const { data } = await sb.storage.from("membership-uploads").createSignedUrl(r.upload_path, 3600);
        url = data?.signedUrl ?? null;
      }
      return { ...r, url };
    })
  );

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 20px", fontFamily: "system-ui, sans-serif", color: "#1b1f3b" }}>
      <h1 style={{ fontSize: 26, marginBottom: 4 }}>Membership submissions</h1>
      <p style={{ color: "#6b7089", marginBottom: 24 }}>{items.length} total, newest first</p>
      <div style={{ overflowX: "auto", border: "1px solid #e3e5ee", borderRadius: 8 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead>
            <tr style={{ background: "#f3f4f8", textAlign: "left" }}>
              {["Reference", "Submitted", "Name", "Contact", "Membership", "Option", "Rating", "Upload"].map((h) => (
                <th key={h} style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} style={{ borderTop: "1px solid #e3e5ee", verticalAlign: "top" }}>
                <td style={{ padding: "10px 12px", fontWeight: 600, whiteSpace: "nowrap" }}>{r.reference}</td>
                <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{new Date(r.created_at).toLocaleString()}</td>
                <td style={{ padding: "10px 12px" }}>{r.full_name}<br /><span style={{ color: "#6b7089" }}>{r.country}</span></td>
                <td style={{ padding: "10px 12px" }}>{r.email}<br />{r.phone}</td>
                <td style={{ padding: "10px 12px" }}>
                  {r.membership_username}<br />ID: {r.membership_holder_id}<br />MN: {r.membership_number}
                </td>
                <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                  {r.processing_option === "A" ? "A – WMEGRP" : "B – WME"}
                  {r.processing_option === "B" && <><br /><span style={{ color: "#6b7089" }}>Consent: {r.option_b_consent ? "Yes" : "No"}</span></>}
                </td>
                <td style={{ padding: "10px 12px" }}>{r.rating}/10</td>
                <td style={{ padding: "10px 12px" }}>
                  {r.url ? <a href={r.url} target="_blank" rel="noreferrer">{r.upload_name}</a> : "—"}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={8} style={{ padding: 24, color: "#6b7089" }}>No submissions yet. They appear here as soon as someone submits the form.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
