import { extractText } from "unpdf";

export const PDF_MAX_BYTES = 3_000_000;
export const DOCUMENT_CONTENT_MAX_LENGTH = 30_000;

// "%PDF-"
const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;

export function isPdfHeader(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_SIGNATURE.length) {
    return false;
  }

  return PDF_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

export function normalizeExtractedPdfText(raw: string): {
  text: string;
  truncated: boolean;
} {
  const normalized = raw
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ \u00A0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (normalized.length <= DOCUMENT_CONTENT_MAX_LENGTH) {
    return { text: normalized, truncated: false };
  }

  return {
    text: normalized.slice(0, DOCUMENT_CONTENT_MAX_LENGTH).trimEnd(),
    truncated: true,
  };
}

export async function extractPdfText(bytes: Uint8Array): Promise<{
  text: string;
  truncated: boolean;
}> {
  const { text } = await extractText(bytes, { mergePages: true });

  return normalizeExtractedPdfText(typeof text === "string" ? text : "");
}
