export interface Segment {
  text: string;
  hit: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function splitByTerms(text: string, terms: string[]): Segment[] {
  const valid = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (valid.length === 0) return [{ text, hit: false }];

  const pattern = new RegExp(`(${valid.map(escapeRegExp).join("|")})`, "g");
  return text
    .split(pattern)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, hit: valid.includes(part) }));
}
