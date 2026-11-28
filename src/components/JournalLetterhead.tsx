import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { JournalWorkspaceData } from "@/lib/journal-domain";

type Journal = JournalWorkspaceData["journals"][number];
type Settings = JournalWorkspaceData["settings"];

function logoPath(settings: Settings, journalId: string): string {
  const setting = settings.find((item) => item.key === `journal_logo:${journalId}`);
  const value = setting?.value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const path = value["storagePath"];
  return typeof path === "string" ? path : "";
}

export function JournalLetterhead({
  journal,
  settings = [],
}: {
  journal?: Journal;
  settings?: Settings;
}) {
  const [logoUrl, setLogoUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLogoUrl("");
    if (!journal?.id) return;

    const path = logoPath(settings, journal.id);
    if (!path) return;

    void supabase.storage.from("journal-logos").createSignedUrl(path, 60 * 60)
      .then(({ data, error }) => {
        if (!cancelled && !error && data?.signedUrl) setLogoUrl(data.signedUrl);
      })
      .catch((error: unknown) => {
        console.error("Journal letterhead logo could not be loaded.", error);
      });

    return () => { cancelled = true; };
  }, [journal?.id, settings]);

  if (!journal) return null;

  const details = [
    journal.publisher,
    journal.address,
    journal.email ? `Email: ${journal.email}` : "",
    journal.website ? `Website: ${journal.website}` : "",
    journal.e_issn ? `E-ISSN: ${journal.e_issn}` : "",
    journal.p_issn ? `P-ISSN: ${journal.p_issn}` : "",
  ].filter((item): item is string => Boolean(item?.trim()));

  return (
    <header
      className="print-document mb-4 bg-white px-6 py-5 text-black"
      style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: "11px", lineHeight: 1.4 }}
      aria-label={`Kop surat ${journal.name}`}
    >
      <div style={{ display: "grid", gridTemplateColumns: "76px minmax(0, 1fr) 76px", alignItems: "center", gap: "12px" }}>
        <div style={{ width: 76, height: 76, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {logoUrl && <img src={logoUrl} alt={`Logo ${journal.name}`} style={{ maxWidth: "76px", maxHeight: "76px", objectFit: "contain" }} />}
        </div>
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", margin: 0 }}>{journal.name}</p>
          {details.map((detail, index) => (
            <p key={index} style={{ fontSize: "11px", margin: "2px 0", whiteSpace: "pre-wrap" }}>{detail}</p>
          ))}
        </div>
        <div aria-hidden="true" />
      </div>
      <div style={{ borderTop: "3px double #111", marginTop: "12px" }} />
    </header>
  );
}
