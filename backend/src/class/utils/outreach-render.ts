// backend/src/class/utils/outreach-render.ts
//
// Turning one Mail & SMS message into each person's copy:
//   {{name}} / {{student_id}} / {{university|your university}} ...
// plus a small HTML cleaner (only simple formatting survives) and the
// branded email frame.

import { classFrontendUrl } from '../config/class.constants';
import { OUTREACH_VARIABLES, OutreachCta, OutreachVars } from '../types/class-outreach.types';

/* ------------------------------------------------------------ variables */

// {{ key }} or {{ key | fallback }}
const TOKEN = /\{\{\s*([A-Za-z][A-Za-z0-9_ ]*?)\s*(?:\|\s*([^{}]*?)\s*)?\}\}/g;

const KEYS = OUTREACH_VARIABLES.map((v) => v.key) as string[];

// Older spellings (the workshop panel used {{registrationId}}).
const ALIASES: Record<string, keyof OutreachVars> = {
  fullname: 'name',
  firstname: 'first_name',
  studentid: 'student_id',
  id: 'student_id',
  registrationid: 'registration_id',
  regid: 'registration_id',
  mobile: 'phone',
  whatsapp: 'phone',
  dept: 'department',
};

export function variableKey(raw: string): keyof OutreachVars | null {
  const plain = raw.trim().toLowerCase().replace(/\s+/g, '_');
  if (KEYS.includes(plain)) return plain as keyof OutreachVars;

  const squeezed = plain.replace(/_/g, '');
  const direct = KEYS.find((key) => key.replace(/_/g, '') === squeezed);
  if (direct) return direct as keyof OutreachVars;

  return ALIASES[squeezed] ?? null;
}

// Every {{...}} that is not a known variable.
export function unknownVariables(...texts: (string | undefined | null)[]): string[] {
  const unknown = new Set<string>();

  for (const text of texts) {
    for (const match of String(text || '').matchAll(TOKEN)) {
      if (!variableKey(match[1])) unknown.add(match[1].trim());
    }
  }

  return [...unknown];
}

export function usedVariables(...texts: (string | undefined | null)[]): (keyof OutreachVars)[] {
  const used = new Set<keyof OutreachVars>();

  for (const text of texts) {
    for (const match of String(text || '').matchAll(TOKEN)) {
      const key = variableKey(match[1]);
      if (key) used.add(key);
    }
  }

  return [...used];
}

export const escapeHtml = (value: string) =>
  String(value).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

// Put each person's values in. In HTML the values are escaped.
export function fillVariables(text: string, vars: OutreachVars, html: boolean): string {
  return String(text || '').replace(TOKEN, (whole, rawKey: string, fallback?: string) => {
    const key = variableKey(rawKey);
    if (!key) return whole;

    const value = (vars[key] || '').trim() || (fallback ?? '').trim();
    return html ? escapeHtml(value) : value;
  });
}

// "Md. Abdullah Al Mamun" -> "Abdullah"
const NAME_PREFIXES = new Set([
  'md', 'mohammad', 'mohammed', 'muhammad', 'mohd', 'mst', 'most', 'mosammat', 'mossammat', 'sk', 'dr', 'mr', 'mrs', 'ms', 'miss',
]);

export function firstNameOf(fullName: string): string {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  const meaningful = parts.find((part) => !NAME_PREFIXES.has(part.toLowerCase().replace(/\./g, '')));
  return meaningful ?? parts[0] ?? '';
}

export function sampleVars(): OutreachVars {
  return Object.fromEntries(OUTREACH_VARIABLES.map((v) => [v.key, v.sample])) as unknown as OutreachVars;
}

/* ---------------------------------------------------------- html clean */

const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|svg|math|template|noscript|head|title|textarea|select|button)\b[\s\S]*?<\/\1\s*>/gi;

const RENAME: Record<string, string> = {
  b: 'strong',
  i: 'em',
  strike: 's',
  del: 's',
  h1: 'h2',
  h4: 'h3',
  h5: 'h3',
  h6: 'h3',
  div: 'p',
};

const ALLOWED = new Set(['p', 'br', 'strong', 'em', 'u', 's', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'blockquote', 'hr']);
const VOID = new Set(['br', 'hr']);

// Inline styles, because many mail apps ignore <style> blocks.
const STYLE: Record<string, string> = {
  p: 'margin:0 0 14px;',
  h2: 'margin:22px 0 10px;font-size:20px;line-height:28px;color:#263D55;',
  h3: 'margin:18px 0 8px;font-size:17px;line-height:25px;color:#263D55;',
  ul: 'margin:0 0 14px;padding-left:22px;',
  ol: 'margin:0 0 14px;padding-left:22px;',
  li: 'margin:0 0 6px;',
  blockquote: 'margin:0 0 14px;padding:10px 16px;border-left:4px solid #D79A89;background:#FBF4F1;color:#4B5563;',
  hr: 'border:none;border-top:1px solid #E5E9F0;margin:22px 0;',
  a: 'color:#3A5A78;font-weight:600;text-decoration:underline;',
};

function safeHref(attrs: string): string | null {
  const match = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(attrs);
  if (!match) return null;

  const href = (match[1] ?? match[2] ?? match[3] ?? '')
    .replace(/&amp;/g, '&')
    .trim();

  if (/^(https?:\/\/|mailto:|tel:)/i.test(href) || /^\{\{[^}]+\}\}$/.test(href)) return href;
  return null;
}

const textPart = (text: string) => text.replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Keeps simple formatting only: paragraphs, bold, italic, underline,
 * lists, two heading sizes, quotes, lines and https / mailto links. Every
 * other tag is removed (its text stays) and every attribute is dropped.
 */
export function cleanEmailHtml(input: string): string {
  const html = String(input || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(DROP_WITH_CONTENT, '');

  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  const linkStack: boolean[] = [];
  let out = '';
  let last = 0;

  for (const match of html.matchAll(tag)) {
    out += textPart(html.slice(last, match.index));
    last = match.index! + match[0].length;

    const closing = match[1] === '/';
    const raw = match[2].toLowerCase();
    const name = RENAME[raw] ?? raw;

    if (!ALLOWED.has(name)) continue;

    if (name === 'a') {
      if (closing) {
        if (linkStack.pop()) out += '</a>';
        continue;
      }
      const href = safeHref(match[3]);
      linkStack.push(Boolean(href));
      if (href) out += `<a href="${escapeHtml(href)}" style="${STYLE.a}" target="_blank" rel="noopener">`;
      continue;
    }

    if (VOID.has(name)) {
      if (!closing) out += name === 'hr' ? `<hr style="${STYLE.hr}">` : '<br>';
      continue;
    }

    out += closing ? `</${name}>` : `<${name}${STYLE[name] ? ` style="${STYLE[name]}"` : ''}>`;
  }

  out += textPart(html.slice(last));

  while (linkStack.pop()) out += '</a>';

  // Text before the first block (no paragraph around it) gets one.
  const firstBlock = out.search(/<(p|h2|h3|ul|ol|blockquote|hr)\b/);
  const lead = firstBlock === -1 ? out : out.slice(0, firstBlock);
  if (lead.replace(/<br>|&nbsp;|\s/g, '')) {
    out = `<p style="${STYLE.p}">${lead.replace(/(<br>\s*)+$/, '')}</p>${firstBlock === -1 ? '' : out.slice(firstBlock)}`;
  }

  // Drop empty paragraphs at the very end.
  return out.replace(/(<p[^>]*>(\s|&nbsp;|<br>)*<\/p>\s*)+$/g, '').trim();
}

export function htmlToText(html: string): string {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h2|h3|li|blockquote)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function hasText(html: string): boolean {
  return htmlToText(html).replace(/\s+/g, '').length > 0;
}

/* -------------------------------------------------------- email frame */

export function emailFrame(options: {
  subject: string;
  preheader?: string;
  bodyHtml: string;
  cta?: OutreachCta | null;
}): string {
  const site = classFrontendUrl();
  const pre = options.preheader?.trim();

  const button = options.cta?.label && options.cta?.url
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px;"><tr><td style="border-radius:10px;background:#3A5A78;">
        <a href="${escapeHtml(options.cta.url)}" target="_blank" rel="noopener" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${escapeHtml(options.cta.label)}</a>
       </td></tr></table>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(options.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#F3F5F9;">
${pre ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(pre)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F5F9;padding:28px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #E5E9F0;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;">
    <tr><td style="background:#263D55;padding:20px 30px;">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle;"><img src="https://www.researchustad.org/logo.png" width="38" height="38" alt="" style="display:block;border-radius:8px;background:#ffffff;"></td>
        <td style="vertical-align:middle;padding-left:12px;">
          <div style="font-size:17px;font-weight:700;color:#ffffff;line-height:22px;">Research Ustad</div>
          <div style="font-size:12px;color:#F0C9BE;line-height:18px;">Learning Platform</div>
        </td>
      </tr></table>
    </td></tr>
    <tr><td style="height:4px;background:#D79A89;line-height:4px;font-size:0;">&nbsp;</td></tr>
    <tr><td style="padding:32px 30px 10px;font-size:15px;line-height:25px;color:#273244;">
      ${options.bodyHtml}
      ${button}
    </td></tr>
    <tr><td style="padding:16px 30px 28px;font-size:14px;line-height:22px;color:#4B5563;">
      <div style="border-top:1px solid #EEF1F5;padding-top:18px;">
        Regards,<br>
        <strong style="color:#263D55;">Research Ustad Team</strong><br>
        <a href="https://www.researchustad.org" style="color:#3A5A78;text-decoration:none;">researchustad.org</a>
        &nbsp;·&nbsp; <a href="https://wa.me/8801724653054" style="color:#3A5A78;text-decoration:none;">WhatsApp +880 1724-653054</a>
        &nbsp;·&nbsp; <a href="mailto:info@researchustad.org" style="color:#3A5A78;text-decoration:none;">info@researchustad.org</a>
      </div>
    </td></tr>
  </table>
  <div style="max-width:600px;margin:14px auto 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#94A3B8;text-align:center;">
    You received this email because you are a Research Ustad student.
    <a href="${escapeHtml(site)}/class/student" style="color:#94A3B8;">Open my dashboard</a>
  </div>
</td></tr>
</table>
</body>
</html>`;
}

/* ----------------------------------------------------------------- sms */

const GSM = new Set(
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'.split(''),
);
const GSM_EXTRA = new Set('^{}\\[~]|€'.split(''));

// How many SMS one text uses (Bangla = Unicode = 70 letters per SMS).
export function smsInfo(text: string) {
  const chars = [...String(text || '')];
  const unicode = chars.some((c) => !GSM.has(c) && !GSM_EXTRA.has(c));
  const length = unicode ? chars.length : chars.reduce((n, c) => n + (GSM_EXTRA.has(c) ? 2 : 1), 0);
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  const parts = length === 0 ? 0 : length <= single ? 1 : Math.ceil(length / multi);

  return { length, unicode, parts };
}
