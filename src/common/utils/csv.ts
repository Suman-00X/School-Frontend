/* CSV files built in the browser (RFC 4180), safe to open in a spreadsheet (AUD-126): a cell
   starting with = + - @, a tab or a carriage return would be read as a formula, so it gets a
   leading apostrophe. A plain negative number (-500, -12.50) stays a number. The same rule as
   the API's own CSV exports (School-Backend common/export/exporters.js). */

const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NEGATIVE = /^-\d+(\.\d+)?$/;

export function csvCell(value: string | number | null | undefined) {
  let text = value === null || value === undefined ? "" : String(value);
  if (FORMULA_START.test(text) && !PLAIN_NEGATIVE.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/* Rows of cells -> the file's text, CRLF line ends */
export const toCsv = (rows: (string | number | null | undefined)[][]) =>
  rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
