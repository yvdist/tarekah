import {
  DEFAULT_TIME_ZONE,
  resolveTimeZone,
  shortTimeZoneLabel,
} from "@/lib/timezone";
import { SOURCE_LABELS, STATUS_LABELS, WORK_TYPE_LABELS } from "./labels";
import type { ApplicationExportRow } from "./queries";

type Cell = string | number | null;

// Excel only reads UTF-8 correctly when the file starts with a byte order mark.
const BOM = "\uFEFF";

// A spreadsheet runs a cell starting with one of these as a formula. Notes and
// names are free text, so such cells get a leading apostrophe to stay text.
const FORMULA_START = /^[=+\-@\t\r]/;

function escapeCell(value: Cell) {
  if (value === null) {
    return "";
  }

  if (typeof value === "number") {
    return String(value);
  }

  const text = FORMULA_START.test(value) ? `'${value}` : value;

  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// RFC 4180: comma-separated, CRLF line endings, quotes doubled inside quotes.
export function toCsv(headers: readonly string[], rows: readonly Cell[][]) {
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(","));

  return `${BOM}${lines.join("\r\n")}\r\n`;
}

function makeFormatter(timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: resolveTimeZone(timeZone),
  });
}

// "YYYY-MM-DD HH:mm" in the user's timezone, which spreadsheets parse as a date.
const formatTimestamp = (value: Date | null, formatter: Intl.DateTimeFormat) =>
  value ? formatter.format(value) : null;

function buildColumns(
  timeZone: string,
): ReadonlyArray<
  readonly [header: string, cell: (row: ApplicationExportRow) => Cell]
> {
  const safeTz = resolveTimeZone(timeZone);
  const formatter = makeFormatter(safeTz);
  const tzLabel = shortTimeZoneLabel(safeTz);

  return [
    ["Perusahaan", (row) => row.companyName],
    ["Posisi", (row) => row.position],
    ["Status", (row) => STATUS_LABELS[row.status]],
    ["Sumber", (row) => SOURCE_LABELS[row.source]],
    ["Detail sumber", (row) => row.sourceDetail],
    [
      "Tipe kerja",
      (row) => (row.workType ? WORK_TYPE_LABELS[row.workType] : null),
    ],
    ["Lokasi", (row) => row.location],
    ["Gaji minimum", (row) => row.salaryMin],
    ["Gaji maksimum", (row) => row.salaryMax],
    ["Mata uang", (row) => row.salaryCurrency],
    ["Tanggal apply", (row) => row.appliedAt],
    [
      `Status berubah (${tzLabel})`,
      (row) => formatTimestamp(row.statusChangedAt, formatter),
    ],
    [
      `Follow-up terakhir (${tzLabel})`,
      (row) => formatTimestamp(row.lastFollowedUpAt, formatter),
    ],
    ["Versi CV", (row) => row.cvLabel],
    ["Versi cover letter", (row) => row.coverLetterLabel],
    ["Link loker", (row) => row.jobUrl],
    ["Catatan", (row) => row.notes],
    ["Deskripsi pekerjaan", (row) => row.jobDescription],
    [`Dibuat (${tzLabel})`, (row) => formatTimestamp(row.createdAt, formatter)],
  ];
}

export function applicationsToCsv(
  rows: readonly ApplicationExportRow[],
  timeZone: string = DEFAULT_TIME_ZONE,
) {
  const columns = buildColumns(timeZone);

  return toCsv(
    columns.map(([header]) => header),
    rows.map((row) => columns.map(([, cell]) => cell(row))),
  );
}
