// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createZipBlob } from "./backup-archive";

describe("createZipBlob", () => {
  it("creates a readable ZIP container with local and central directory records", async () => {
    const blob = createZipBlob([
      { path: "storage-manifest.json", data: new TextEncoder().encode('{"objectCount":1}') },
      { path: "storage/templates/template.pdf", data: new Uint8Array([0x25, 0x50, 0x44, 0x46]) },
    ]);

    expect(blob.type).toBe("application/zip");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const view = new DataView(bytes.buffer);
    const signature = (offset: number) => view.getUint32(offset, true);

    expect(signature(0)).toBe(0x04034b50);
    expect(signature(bytes.length - 22)).toBe(0x06054b50);

    const endOffset = bytes.length - 22;
    const centralOffset = view.getUint32(endOffset + 16, true);
    expect(signature(centralOffset)).toBe(0x02014b50);
    expect(view.getUint16(endOffset + 10, true)).toBe(2);

    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain("storage-manifest.json");
    expect(decoded).toContain("storage/templates/template.pdf");
  });

  it("rejects archive paths that could escape the archive root", () => {
    expect(() => createZipBlob([
      { path: "../outside.txt", data: new Uint8Array([1]) },
    ])).toThrow("Invalid archive path.");
  });
});
