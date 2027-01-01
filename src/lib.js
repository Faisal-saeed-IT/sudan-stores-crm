import { ICONS } from './icons.js';

export class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = (v) => Array.isArray(v) ? v.map(val).join('') : v instanceof Raw ? v.s : (v === null || v === undefined || v === false) ? '' : esc(v);
/** قالب HTML: أي قيمة بتتنظف تلقائياً (ضد XSS) إلا لو كانت Raw */
export const html = (s, ...v) => new Raw(s.reduce((a, p, i) => a + p + (i < v.length ? val(v[i]) : ''), ''));

export const icon = (name, cls = 'w-5 h-5') => raw(`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`);
export const ic = (name) => icon(name, 'ic-inline');

export const STATUSES = ['جديد', 'مؤكد', 'جاهز', 'مع المندوب', 'تم التسليم', 'ملغي', 'راجع'];
export const CITIES = ['القاهرة', 'الرياض', 'جدة', 'دبي', 'بورتسودان', 'عطبرة', 'أم درمان', 'مدني', 'كمبالا'];
export const CURRENCIES = ['SDG', 'EGP', 'SAR', 'AED', 'USD'];
export const PAY_METHODS = ['بنكك', 'فوري', 'ماي كاشي', 'كاش', 'تحويل مصر', 'تحويل السعودية', 'أخرى'];
export const TRUST = ['ممتاز', 'جديد', 'كثير الإلغاء', 'بلاك ليست'];

export const num = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
export const toNum = (v) => Number(v) || 0;
export const digits = (s) => String(s || '').replace(/\D/g, '');
/** التاريخ بتوقيت السودان (UTC+2) */
export const today = (plusDays = 0) => new Date(Date.now() + 2 * 3600e3 + plusDays * 864e5).toISOString().slice(0, 10);

export const options = (list, selected) => list.map((v) => html`<option ${v === selected ? raw('selected') : ''}>${v}</option>`);
export const badge = (text, cls) => html`<span class="pro-badge ${cls}">${text}</span>`;
export const trustClass = (t) => t === 'ممتاز' ? 'b-green' : t === 'بلاك ليست' ? 'b-red' : t === 'كثير الإلغاء' ? 'b-amber' : 'b-blue';
export const title = (i, text) => html`<h3 class="font-extrabold mb-2 flex items-center gap-2"><span class="title-ic">${icon(i)}</span> ${text}</h3>`;
export const flash = (text, bg = '#ecfdf5') => html`<div class="pro-card mb-3" style="background:${bg}">${text}</div>`;
export const empty = (cols, text) => html`<tr><td colspan="${cols}" class="text-center text-slate-400 py-6">${text}</td></tr>`;
export const table = (heads, rows) => html`<div class="overflow-x-auto"><table class="pro-table"><tr>${heads.map((h) => html`<th>${h}</th>`)}</tr>${rows}</table></div>`;

/** طبقة قاعدة البيانات. بدون D1 مربوطة: القراءة بترجع فاضية. */
export function database(d1) {
  const stmt = (sql, args) => d1.prepare(sql).bind(...args.map((a) => a === undefined ? null : a));
  return {
    ready: !!d1,
    all: async (sql, ...a) => d1 ? (await stmt(sql, a).all()).results : [],
    first: async (sql, ...a) => d1 ? await stmt(sql, a).first() : null,
    value: async (sql, ...a) => d1 ? (Object.values(await stmt(sql, a).first() || {})[0] ?? 0) : 0,
    run: async (sql, ...a) => (await stmt(sql, a).run()).meta,
  };
}
