import type { CustomerInput as Row } from "./store";

/** Splits CSV text into cells; handles quotes, commas and line breaks inside quotes. */
function csv(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === "," || c === "\n") {
      rows.at(-1)!.push(cell.trim());
      cell = "";
      if (c === "\n") rows.push([]);
    } else if (c !== "\r") cell += c;
  }
  rows.at(-1)!.push(cell.trim());
  return rows.filter((r) => r.some(Boolean));
}

/** Contacts from a phone export (.vcf) or a spreadsheet (.csv with a header row). */
export function parseContacts(raw: string): Row[] {
  const text = raw.replace(/^\uFEFF/, "");
  if (/BEGIN:VCARD/i.test(text)) {
    return text.replace(/\r?\n[ \t]/g, "").split(/END:VCARD/i).map((card) => {
      const get = (k: string) => card.match(new RegExp(`^(?:item\\d+\\.)?${k}(?:;[^:\\n]*)?:(.*)$`, "im"))?.[1]?.trim().replace(/\\([,;])/g, "$1") ?? "";
      const adr = get("ADR").split(";");
      return { name: get("FN"), phone: get("TEL").replace(/^tel:/i, ""), email: get("EMAIL"), address: adr[2] ?? "", city: adr[3] ?? "", notes: "" };
    }).filter((c) => c.name);
  }
  const [head, ...rows] = csv(text);
  if (!head) return [];
  const h = head.map((x) => x.toLowerCase());
  const col = (...names: RegExp[]) => { for (const n of names) { const i = h.findIndex((x) => n.test(x)); if (i >= 0) return i; } return -1; };
  const first = col(/first.?name/), last = col(/last.?name/), full = col(/^(full |customer |display )?name$/);
  const cols = { phone: col(/phone.*value/, /phone|mobile|cell/), email: col(/e-?mail.*value/, /e-?mail/), address: col(/street/, /address/), city: col(/city|town/), notes: col(/note/) };
  return rows.map((r) => {
    const at = (i: number) => (i >= 0 ? (r[i] ?? "") : "");
    return { name: at(full) || [at(first), at(last)].filter(Boolean).join(" "), phone: at(cols.phone), email: at(cols.email), address: at(cols.address), city: at(cols.city), notes: at(cols.notes) };
  }).filter((c) => c.name);
}
