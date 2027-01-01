import { html, icon, ic } from './lib.js';

const NAV = [['dashboard', 'dashboard', 'الداشبورد'], ['customers', 'users', 'العملاء'], ['products', 'bag', 'المنتجات'], ['orders', 'box', 'الطلبات'],
  ['payments', 'card', 'المدفوعات'], ['agents', 'truck', 'المناديب'], ['reports', 'chart', 'التقارير'], ['inquiries', 'chat', 'الاستفسارات'],
  ['debts', 'cash', 'الديون'], ['expenses', 'receipt', 'مصاريف وأرباح'], ['closing', 'clipboard', 'الجرد اليومي'],
  ['stock_broadcast', 'megaphone', 'مخزون + بث'], ['guide', 'book', 'شرح النظام'], ['plans', 'crown', 'الاشتراك']];

const head = (t) => html`<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${t}</title>
<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#1e1b4b"><link rel="icon" type="image/png" href="/icons/icon-192.png"><link rel="apple-touch-icon" href="/icons/icon-192.png">
<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');</script>
<link rel="stylesheet" href="/assets/tailwind.css"><link rel="stylesheet" href="/assets/style-pro.css"></head>`;

export const appPage = ({ page, store, dbReady, body }) => html`<!DOCTYPE html><html lang="ar" dir="rtl">${head('Sudan Stores CRM — نظام الاستورات الذكي')}<body>
<div class="flex min-h-screen">
<aside class="pro-sidebar w-60 p-4 hidden md:flex flex-col gap-1 text-white sticky top-0 h-screen overflow-y-auto">
  <div class="flex items-center gap-2 mb-4 px-2">
    <div class="w-10 h-10 rounded-2xl bg-white flex items-center justify-center"><span class="text-violet-700">${icon('bag', 'w-6 h-6')}</span></div>
    <div><div class="font-extrabold">Sudan Stores CRM</div><div class="text-xs text-violet-200">${store?.name || 'متجري'}</div></div>
  </div>
  ${NAV.map(([p, i, t]) => html`<a class="pro-link ${page === p ? 'active' : ''}" href="?page=${p}">${icon(i)} ${t}</a>`)}
</aside>
<div class="flex-1 min-w-0">
<div class="md:hidden bg-slate-900 text-white p-3 flex gap-2 overflow-x-auto text-sm">${NAV.map(([p, i, t]) => html`<a class="p-2 shrink-0" title="${t}" href="?page=${p}">${icon(i)}</a>`)}</div>
<div class="bg-white/80 backdrop-blur border-b p-4 flex items-center justify-between sticky top-0 z-10">
  <div class="flex items-center gap-3"><span class="greet-ic">${icon('hand')}</span><div class="font-extrabold text-slate-800">مرحباً بك</div></div>
  <span class="pro-status">${store?.plan || 'trial'} نشط</span>
</div>
<div class="p-4 md:p-6 max-w-6xl mx-auto">
${dbReady ? '' : html`<div class="pro-card mb-4" style="background:#fef3c7">${ic('alert')} <b>قاعدة البيانات لسه ما مربوطة.</b> الصفحات بتظهر فاضية، والحفظ ما شغال.</div>`}
${body}
</div>
<footer class="text-center text-slate-400 text-xs p-6">Sudan Stores CRM — صُنع بحب للسوق السوداني</footer>
</div></div></body></html>`;

export const publicPage = (body) => html`<!DOCTYPE html><html lang="ar" dir="rtl">${head('Sudan Stores CRM')}
<body class="p-4" style="background:linear-gradient(135deg,#0f172a,#4c1d95,#7c3aed)"><div class="p-4 max-w-4xl mx-auto">${body}</div></body></html>`;
