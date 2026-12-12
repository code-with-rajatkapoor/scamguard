// CSV helpers for exported scan history.
//
// A cell must be quoted when it holds a comma, a double quote or a line break.
// Inner double quotes are doubled, as RFC 4180 requires.

export function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
