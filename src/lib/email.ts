/**
 * Branded HTML email layout for everything the site sends. Table-based, inline styles,
 * web-safe fonts, 600px wide: the subset that renders the same in Outlook, Gmail and Apple Mail.
 * Palette follows docs/DESIGN.md: charcoal header, gold rule, blue links, yellow button.
 */
import { CONTACT, SITE_NAME, SITE_URL } from "@/lib/site";

/** Images in email need an absolute URL that works before and after the cutover. */
const ASSET_BASE = "https://vimtc.vercel.app";
const LOGO = `${ASSET_BASE}/images/theme/main-logo.png`;

const INK = "#1F232B", SOFT = "#545A66", META = "#6E7482", RULE = "#D9DCE2", GRAY = "#F1F2F4", CHARCOAL = "#24272D", BLUE = "#2B4C8C", GOLD = "#F2C94C";
const SANS = "Arial, Helvetica, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
const nl2br = (s: string) => escapeHtml(s).replace(/\n/g, "<br>");

export type EmailBlock =
  | { type: "paragraph"; html: string }
  | { type: "heading"; text: string }
  | { type: "steps"; items: string[] }
  | { type: "table"; rows: [string, string][]; caption?: string }
  | { type: "button"; label: string; href: string }
  | { type: "note"; html: string };

export type EmailOptions = {
  /** Hidden preview line shown by inbox clients after the subject. */
  preheader: string;
  /** Small label above the title, e.g. "Application received". */
  kicker?: string;
  title: string;
  blocks: EmailBlock[];
  /** Why the recipient got this, shown in the footer. */
  reason: string;
};

function renderBlock(b: EmailBlock): string {
  switch (b.type) {
    case "paragraph":
      return `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:26px;color:${INK}">${b.html}</p>`;
    case "heading":
      return `<h2 style="margin:28px 0 12px;font-family:${SERIF};font-size:22px;line-height:28px;font-weight:normal;color:${INK}">${escapeHtml(b.text)}</h2>`;
    case "steps":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 20px">${b.items
        .map(
          (t, i) => `<tr>
          <td valign="top" width="44" style="padding:10px 0;border-top:1px solid ${RULE}"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" width="30" height="30" style="width:30px;height:30px;border-radius:15px;background:${GOLD};font-family:${SANS};font-size:13px;font-weight:bold;color:${INK}">${i + 1}</td></tr></table></td>
          <td valign="top" style="padding:12px 0 12px 6px;border-top:1px solid ${RULE};font-family:${SANS};font-size:15px;line-height:23px;color:${INK}">${escapeHtml(t)}</td>
        </tr>`,
        )
        .join("")}<tr><td colspan="2" style="border-top:1px solid ${RULE};font-size:0;line-height:0">&nbsp;</td></tr></table>`;
    case "table":
      return `${b.caption ? `<p style="margin:0 0 8px;font-family:${SANS};font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${META}">${escapeHtml(b.caption)}</p>` : ""}<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 20px;border:1px solid ${RULE};border-collapse:collapse">${b.rows
        .filter(([, v]) => v && v.trim())
        .map(
          ([k, v], i) => `<tr style="background:${i % 2 ? "#FFFFFF" : GRAY}">
          <td valign="top" width="38%" style="padding:10px 14px;font-family:${SANS};font-size:14px;line-height:20px;color:${SOFT};border-bottom:1px solid ${RULE}">${escapeHtml(k)}</td>
          <td valign="top" style="padding:10px 14px;font-family:${SANS};font-size:14px;line-height:20px;color:${INK};border-bottom:1px solid ${RULE}">${nl2br(v)}</td>
        </tr>`,
        )
        .join("")}</table>`;
    case "button":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px"><tr><td align="center" bgcolor="${GOLD}" style="border-radius:27px;background:${GOLD}"><a href="${escapeHtml(b.href)}" style="display:inline-block;padding:15px 28px;font-family:${SANS};font-size:15px;font-weight:bold;color:${INK};text-decoration:none;border-radius:27px">${escapeHtml(b.label)}</a></td></tr></table>`;
    case "note":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 20px"><tr><td style="padding:14px 18px;background:${GRAY};border-left:3px solid ${GOLD};font-family:${SANS};font-size:14px;line-height:22px;color:${SOFT}">${b.html}</td></tr></table>`;
  }
}

export function renderEmail(o: EmailOptions): string {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${escapeHtml(o.title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  @media only screen and (max-width: 620px) { .wrap { width: 100% !important; } .pad { padding-left: 20px !important; padding-right: 20px !important; } .title { font-size: 26px !important; line-height: 32px !important; } }
  a { color: ${BLUE}; }
</style>
</head>
<body style="margin:0;padding:0;background:${GRAY};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${GRAY};font-size:1px;line-height:1px">${escapeHtml(o.preheader)}${"&nbsp;&zwnj;".repeat(40)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="${GRAY}" style="background:${GRAY}">
<tr><td align="center" style="padding:32px 12px">
  <table role="presentation" class="wrap" cellpadding="0" cellspacing="0" border="0" width="600" style="width:600px;max-width:100%">
    <!-- header -->
    <tr><td bgcolor="${CHARCOAL}" style="background:${CHARCOAL};border-radius:14px 14px 0 0;padding:22px 32px" class="pad">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle" width="44"><img src="${LOGO}" width="34" height="46" alt="" style="display:block;border:0;outline:none"></td>
        <td valign="middle" style="padding-left:12px">
          <div style="font-family:${SANS};font-size:17px;font-weight:bold;color:#FFFFFF;line-height:20px">Victory International</div>
          <div style="font-family:${SANS};font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${GOLD};line-height:14px">Ministry Training College</div>
        </td>
      </tr></table>
    </td></tr>
    <tr><td bgcolor="${GOLD}" height="4" style="height:4px;background:${GOLD};font-size:0;line-height:0">&nbsp;</td></tr>
    <!-- body -->
    <tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;padding:36px 32px 12px" class="pad">
      ${o.kicker ? `<p style="margin:0 0 10px;font-family:${SANS};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${META}">${escapeHtml(o.kicker)}</p>` : ""}
      <h1 class="title" style="margin:0 0 18px;font-family:${SERIF};font-size:30px;line-height:36px;font-weight:normal;color:${INK}">${escapeHtml(o.title)}</h1>
      ${o.blocks.map(renderBlock).join("\n")}
    </td></tr>
    <!-- footer -->
    <tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;padding:8px 32px 28px;border-radius:0 0 14px 14px" class="pad">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td style="border-top:1px solid ${RULE};padding-top:18px;font-family:${SANS};font-size:12px;line-height:19px;color:${META}">
        <strong style="color:${SOFT}">${escapeHtml(SITE_NAME)}</strong><br>
        ${escapeHtml(CONTACT.addressLine1)}, ${escapeHtml(CONTACT.addressLine2)}<br>
        <a href="${CONTACT.phoneHref}" style="color:${BLUE};text-decoration:none">${CONTACT.phone}</a> &middot; <a href="mailto:${CONTACT.email}" style="color:${BLUE};text-decoration:none">${CONTACT.email}</a> &middot; <a href="${SITE_URL}" style="color:${BLUE};text-decoration:none">${SITE_URL.replace(/^https?:\/\//, "")}</a>
      </td></tr></table>
    </td></tr>
    <tr><td style="padding:16px 8px 0;font-family:${SANS};font-size:11px;line-height:17px;color:${META};text-align:center">${escapeHtml(o.reason)}<br>&copy; ${year} ${escapeHtml(SITE_NAME)}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

/** Plain-text twin for clients that do not render HTML. */
export function renderText(o: EmailOptions): string {
  const strip = (h: string) => h.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&middot;/g, "·");
  const lines: string[] = [o.title.toUpperCase(), ""];
  for (const b of o.blocks) {
    if (b.type === "paragraph" || b.type === "note") lines.push(strip(b.html), "");
    if (b.type === "heading") lines.push(b.text.toUpperCase(), "");
    if (b.type === "steps") lines.push(...b.items.map((t, i) => `${i + 1}. ${t}`), "");
    if (b.type === "table") lines.push(...b.rows.filter(([, v]) => v && v.trim()).map(([k, v]) => `${k}: ${v}`), "");
    if (b.type === "button") lines.push(`${b.label}: ${b.href}`, "");
  }
  lines.push("--", SITE_NAME, `${CONTACT.addressLine1}, ${CONTACT.addressLine2}`, `${CONTACT.phone} · ${CONTACT.email} · ${SITE_URL}`, "", o.reason);
  return lines.join("\n");
}
