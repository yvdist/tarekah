import { describe, expect, it, vi } from "vitest";
import {
  DOCUMENT_CONTENT_MAX_LENGTH,
  extractPdfText,
  isPdfHeader,
  normalizeExtractedPdfText,
} from "./pdf";

vi.mock("unpdf", () => ({
  extractText: vi.fn(async () => ({
    totalPages: 1,
    text: "  Ringkasan\r\n\r\n\r\nPengalaman\tBackend  ",
  })),
}));

describe("isPdfHeader", () => {
  it("accepts a %PDF- header", () => {
    const bytes = new TextEncoder().encode("%PDF-1.7\n...");
    expect(isPdfHeader(bytes)).toBe(true);
  });

  it("rejects non-PDF bytes and short buffers", () => {
    expect(isPdfHeader(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe(
      false,
    );
    expect(isPdfHeader(new Uint8Array([0x25, 0x50]))).toBe(false);
  });
});

describe("normalizeExtractedPdfText", () => {
  it("normalizes line endings, tabs, and excessive blank lines", () => {
    expect(
      normalizeExtractedPdfText("Halo\r\n\r\n\r\nDunia\t\tKerja   "),
    ).toEqual({
      text: "Halo\n\nDunia Kerja",
      truncated: false,
    });
  });

  it("truncates text exceeding DOCUMENT_CONTENT_MAX_LENGTH", () => {
    const longText = "a".repeat(DOCUMENT_CONTENT_MAX_LENGTH + 50);
    const result = normalizeExtractedPdfText(longText);

    expect(result.truncated).toBe(true);
    expect(result.text.length).toBe(DOCUMENT_CONTENT_MAX_LENGTH);
  });
});

describe("extractPdfText", () => {
  it("returns normalized text from unpdf", async () => {
    const bytes = new TextEncoder().encode("%PDF-1.4");
    await expect(extractPdfText(bytes)).resolves.toEqual({
      text: "Ringkasan\n\nPengalaman Backend",
      truncated: false,
    });
  });
});
