type TitleParts = {
  page: string;
  admin: boolean;
  id?: string;
  subject?: string;
  section?: string;
  dialog?: string;
  access?: string;
};

function compact(value?: string) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  const chars = Array.from(text);
  return chars.length > 56 ? chars.slice(0, 55).join('').trimEnd() + '…' : text;
}

export function formatDocumentTitle({ page, admin, id, subject, section, dialog, access }: TitleParts) {
  const item = compact(subject);
  const number = !item && id && /^\d{1,19}$/.test(id) ? ' #' + id : '';
  const includesPage = (item + ' ').toLowerCase().startsWith(page.toLowerCase() + ' ');
  const context = [item, section, includesPage ? undefined : page + number].filter(Boolean).join(' · ');
  const caption = dialog || access || context;
  return caption + (admin ? ' — Apex L3 (админ)' : ' — Apex L3');
}
