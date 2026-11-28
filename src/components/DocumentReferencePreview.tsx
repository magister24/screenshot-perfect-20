import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Template } from "@/lib/journal-domain";
import { TemplateDocumentPreview } from "./TemplateDocumentPreview";

type PdfReference = { path: string; filename: string };

export function templatePdfReference(path: unknown, name: unknown): PdfReference | undefined {
  if (typeof path !== "string" || !path.trim()) return undefined;
  const filename = typeof name === "string" && name ? name : (path.split("/").pop() ?? "");
  return /\.pdf$/i.test(filename) ? { path, filename } : undefined;
}

export function activePdfReference(
  templates: Template[],
  kind: "review" | "loa",
  journalId: string | null,
) {
  const candidates = templates.filter(
    (template) =>
      template.active &&
      template.type === kind &&
      (!template.journal_id || template.journal_id === journalId) &&
      templatePdfReference(template.file_url, template.filename),
  );
  candidates.sort(
    (a, b) =>
      Number(Boolean(b.journal_id)) - Number(Boolean(a.journal_id)) ||
      b.created_at.localeCompare(a.created_at) ||
      b.id.localeCompare(a.id),
  );
  const template = candidates[0];
  return template ? templatePdfReference(template.file_url, template.filename) : undefined;
}

export function DocumentReferencePreview({
  reference,
  children,
  documentLabel = "Dokumen terisi",
  defaultView = "reference",
}: {
  reference: PdfReference | undefined;
  children: ReactNode;
  documentLabel?: string;
  defaultView?: "reference" | "document";
}) {
  const [showOriginal, setShowOriginal] = useState(defaultView === "reference");
  if (!reference) return children;
  return (
    <>
      <div className="no-print flex flex-wrap gap-2" role="group" aria-label="Jenis pratinjau">
        <Button
          type="button"
          size="sm"
          variant={showOriginal ? "default" : "outline"}
          aria-pressed={showOriginal}
          onClick={() => setShowOriginal(true)}
        >
          PDF acuan asli
        </Button>
        <Button
          type="button"
          size="sm"
          variant={showOriginal ? "outline" : "default"}
          aria-pressed={!showOriginal}
          onClick={() => setShowOriginal(false)}
        >
          {documentLabel}
        </Button>
      </div>
      {showOriginal ? (
        <TemplateDocumentPreview
          key={reference.path}
          path={reference.path}
          filename={reference.filename}
        />
      ) : (
        children
      )}
    </>
  );
}
