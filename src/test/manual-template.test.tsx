import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  defaultTemplateTypes,
  ManualTemplateDocument,
  manualTemplateFields,
} from "@/components/ManualTemplateDocument";

describe("Template dokumen manual", () => {
  it.each([
    ["review", "LEMBAR REVIEW NASKAH", "Rekomendasi"],
    ["invoice", "INVOICE ARTICLE PROCESSING CHARGE", "Total APC"],
    ["loa", "LETTER OF ACCEPTANCE", "Edisi"],
  ] as const)("merender tata letak %s dengan input yang sesuai", (type, title, label) => {
    expect(defaultTemplateTypes).toContain(type);
    expect(manualTemplateFields(type)).toContainEqual(expect.objectContaining({ label }));
    const { getByRole, getByText } = render(
      <ManualTemplateDocument
        type={type}
        journalName="Jurnal Uji"
        values={{ detail0: "<Judul aman>", signatory: "Editor Uji" }}
        exportName="Template uji"
      />,
    );
    expect(getByRole("heading", { name: title })).toBeInTheDocument();
    expect(getByText("<Judul aman>")).toBeInTheDocument();
    expect(getByText("Editor Uji")).toBeInTheDocument();
    expect(getByRole("button", { name: "Unduh DOC" })).toBeInTheDocument();
    expect(getByRole("button", { name: "Cetak / simpan PDF" })).toBeInTheDocument();
  });
});
