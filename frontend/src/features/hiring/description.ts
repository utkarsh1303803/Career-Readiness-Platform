const headings =
  /^(about (?:the |this )?(?:role|position|internship|job|company)|overview|(?:key )?responsibilities|what you(?:'ll| will) do|(?:required|preferred)(?: technical)? skills|skills required|requirements|qualifications|eligibility(?: criteria)?|benefits(?: and perks)?|perks|what we offer|nice to have|job description)\s*(?::\s*(.*))?$/i;
export function splitDescription(raw: string) {
  type Block = { heading: string; lines: { bullet: boolean; text: string }[] };
  const blocks: Block[] = [];
  let current: Block = { heading: "About the role", lines: [] };
  for (const row of raw.split(/\r?\n/)) {
    const value = row.trim();
    const heading = value.replace(/^#+\s*|\*\*/g, "").match(headings);
    if (heading) {
      if (current.lines.length) blocks.push(current);
      current = { heading: heading[1], lines: [] };
      if (heading[2]) current.lines.push({ bullet: false, text: heading[2] });
      continue;
    }
    const bullet = value.match(/^(?:[-*\u2022\u2013\u2713]|\d+[.)])\s+(.+)/);
    if (bullet) current.lines.push({ bullet: true, text: bullet[1] });
    else if (value || current.lines.length) {
      const last = current.lines.at(-1);
      if (last && !last.bullet) last.text += "\n" + row;
      else if (value) current.lines.push({ bullet: false, text: row });
    }
  }
  if (current.lines.length) blocks.push(current);
  return blocks.length
    ? blocks
    : [{ heading: "About the role", lines: [{ bullet: false, text: raw }] }];
}
export function daysLeft(deadline: string, now = new Date()) {
  const today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
  return Math.round((Date.parse(deadline) - Date.parse(today)) / 86400000);
}
