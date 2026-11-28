import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { JournalLetterhead } from "./JournalLetterhead";
import type { JournalWorkspaceData } from "@/lib/journal-domain";

export function TemplateDocumentPreview({
  path,
  filename,
  file,
  journal,
  settings = [],
}: {
  path: string;
  filename: string;
  file?: File;
  journal?: JournalWorkspaceData["journals"][number];
  settings?: JournalWorkspaceData["settings"];
}) {
  const pages = useRef<HTMLDivElement>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const isPdf = /\.pdf$/i.test(filename);
  const isDocx = /\.docx$/i.test(filename);

  useEffect(() => {
    if (!path && !file) return;
    let cancelled = false;
    let objectUrl = "";

    async function load() {
      const result = file
        ? { data: file, error: null }
        : await supabase.storage.from("templates").download(path);
      const { data, error } = result;
      if (error || !data) throw new Error("Berkas template tidak dapat dibuka.");
      if (cancelled) return;

      objectUrl = URL.createObjectURL(isPdf ? new Blob([data], { type: "application/pdf" }) : data);
      setFileUrl(objectUrl);
      if (isDocx) {
        const { renderAsync } = await import("docx-preview");
        if (cancelled) return;
        const documentPages = document.createElement("div");
        await renderAsync(data, documentPages, undefined, {
          renderAltChunks: false,
          useBase64URL: true,
        });
        // Keep links inert inside the preview.
        documentPages.querySelectorAll("a[href]").forEach((link) => link.removeAttribute("href"));
        if (cancelled) return;
        pages.current?.replaceChildren(...documentPages.childNodes);
      }
      setReady(true);
    }

    void load().catch((reason: unknown) => {
      if (!cancelled) {
        setError(
          reason instanceof Error && reason.message === "Berkas template tidak dapat dibuka."
            ? reason.message
            : "Tata letak template ini tidak dapat dirender. Unduh dokumen asli untuk membukanya.",
        );
      }
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, isPdf, isDocx, file]);

  if (!path && !file) return <p role="status">Template ini belum memiliki berkas.</p>;

  return (
    <>
      <JournalLetterhead {...(journal ? { journal } : {})} settings={settings} />
      {error && (
        <p role="alert" className="no-print text-sm text-destructive">
          {error}
        </p>
      )}
      {!ready && !error && (
        <p role="status" className="no-print text-sm">
          Memuat dokumen…
        </p>
      )}
      {isDocx && <div ref={pages} className="print-document template-word-preview overflow-auto" />}
      {isPdf && fileUrl && (
        <iframe
          className="h-[68vh] w-full rounded-md border"
          src={fileUrl + "#view=FitH"}
          title={filename}
        />
      )}
      {ready && !isPdf && !isDocx && (
        <p role="status" className="text-sm">
          Buka berkas DOC di Word atau LibreOffice untuk melihat dan mencetak tata letak asli.
          Unggah versi DOCX atau PDF untuk preview di sini.
        </p>
      )}
      {fileUrl && (
        <div className="no-print flex flex-wrap justify-end gap-2">
          <Button asChild variant="outline">
            <a href={fileUrl} download={filename}>
              <Download /> Unduh dokumen asli
            </a>
          </Button>
          {isPdf && (
            <Button asChild variant="outline">
              <a href={fileUrl} target="_blank" rel="noreferrer">
                Buka PDF untuk dicetak
              </a>
            </Button>
          )}
          {isDocx && ready && (
            <Button type="button" variant="outline" onClick={() => window.print()}>
              Cetak / simpan PDF
            </Button>
          )}
        </div>
      )}
    </>
  );
}
