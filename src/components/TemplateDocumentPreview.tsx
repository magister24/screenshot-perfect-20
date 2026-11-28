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
  const documentRoot = useRef<HTMLDivElement>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [printError, setPrintError] = useState("");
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

  function printWordDocument() {
    if (!documentRoot.current || !ready) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setPrintError("Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.");
      return;
    }
    setPrintError("");
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
    printWindow.document.open();
    printWindow.document.write(
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
        filename.replace(/[<>]/g, "") +
        '</title><style>@page{size:letter portrait;margin:0}html,body{margin:0;padding:0;background:#fff;color:#171717;font-family:"Times New Roman",Times,serif}.template-print-document{position:relative;width:8.5in;min-height:11in;padding:.55in;box-sizing:border-box}.journal-export-document,.journal-export-document *{font-size:11px!important;line-height:1.4!important}.journal-export-document h1,.journal-export-document h2,.journal-export-document h3,.journal-export-document h4,.journal-export-document h5,.journal-export-document h6{font-size:12px!important;line-height:1.25!important}.template-word-preview{overflow:visible!important}.template-word-preview .docx-wrapper,.template-word-preview .docx-wrapper .docx,.template-word-preview .docx-wrapper .docx *{font-family:"Times New Roman",Times,serif!important;font-size:11px!important;line-height:1.4!important}.template-word-preview .docx-wrapper .docx h1,.template-word-preview .docx-wrapper .docx h2,.template-word-preview .docx-wrapper .docx h3,.template-word-preview .docx-wrapper .docx h4,.template-word-preview .docx-wrapper .docx h5,.template-word-preview .docx-wrapper .docx h6{font-size:12px!important;line-height:1.25!important}.template-word-preview .docx-wrapper>section.docx{margin:0 auto!important;box-shadow:none!important;break-after:page;page-break-after:always}.template-word-preview .docx-wrapper>section.docx:last-child{break-after:auto;page-break-after:auto}</style></head><body>' +
        documentRoot.current.outerHTML +
        "</body></html>",
    );
    printWindow.document.close();
  }

  return (
    <>
      <div ref={documentRoot} className="template-print-document">
        <JournalLetterhead {...(journal ? { journal } : {})} settings={settings} />
        {isDocx && <div ref={pages} className="print-document template-word-preview overflow-auto" />}
      </div>
      {printError && <p className="no-print text-sm text-destructive" role="alert">{printError}</p>}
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
            <Button type="button" variant="outline" onClick={printWordDocument}>
              Cetak / simpan PDF
            </Button>
          )}
        </div>
      )}
    </>
  );
}
