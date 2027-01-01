// المناديب، الاستفسارات، المخزون والبث، الشرح، التصدير، الصفحات العامة
import { html, raw, icon, ic, num, toNum, digits, today, options, badge, title, flash, empty, table, CITIES, TRUST } from '../lib.js';

export async function agents({ db, sid, form }) {
  let note = '';
  if (form?.has('add_agent')) {
    await db.run('INSERT INTO delivery_agents(store_id,name,phone,city,fee) VALUES(?,?,?,?,?)', sid, form.get('name'), form.get('phone'), form.get('city'), toNum(form.get('fee')));
    note = flash(html`${ic('check')} تمت إضافة المندوب`);
  }
  const list = await db.all('SELECT * FROM delivery_agents WHERE store_id=? ORDER BY id DESC', sid);
  return html`${note}<div class="grid md:grid-cols-3 gap-4"><div class="pro-card h-fit">${title('truck', 'مندوب جديد')}<form method="post" class="space-y-2">
  <input name="name" class="pro-input" placeholder="اسم المندوب *" required><input name="phone" class="pro-input" placeholder="تلفون" dir="ltr">
  <select name="city" class="pro-input">${options(CITIES)}</select><input name="fee" type="number" class="pro-input" placeholder="رسوم التوصيل">
  <button name="add_agent" class="pro-btn w-full">${icon('save')} حفظ</button></form></div>
  <div class="md:col-span-2 pro-card">${title('truck', `المناديب (${list.length})`)}<div class="grid md:grid-cols-2 gap-3">${list.map((a) => html`<div class="border rounded-2xl p-3 flex items-center gap-3"><div class="stat-ic s-amber">${icon('truck')}</div><div><b>${a.name}</b><div class="text-xs text-slate-500"><span dir="ltr">${a.phone}</span> • ${a.city} • ${a.fee}</div></div></div>`)}</div></div></div>`;
}

export async function inquiries({ db, sid, form }) {
  let note = '';
  if (form?.has('add_inq')) {
    await db.run('INSERT INTO inquiries(store_id,name,phone,insta_user,city,interest,follow_up_date,notes) VALUES(?,?,?,?,?,?,?,?)',
      sid, form.get('name'), form.get('phone'), form.get('insta_user'), form.get('city'), form.get('interest'), form.get('follow_up_date') || null, form.get('notes'));
    note = flash(html`${ic('check')} اتسجلت — محفوظة للمتابعة`);
  }
  for (const [key, status] of [['done', 'تم الشراء'], ['lost', 'لم يتم الشراء']])
    if (form?.has(key)) await db.run('UPDATE inquiries SET status=? WHERE id=? AND store_id=?', status, toNum(form.get(key)), sid);
  const list = await db.all('SELECT * FROM inquiries WHERE store_id=? ORDER BY (follow_up_date IS NULL), follow_up_date ASC, id DESC', sid);
  const late = (r) => r.status === 'جديد' && r.follow_up_date && r.follow_up_date <= today();
  const due = list.filter(late).length;
  return html`${note}${due ? flash(html`${ic('clock')} عندك <b>${due}</b> عميل في انتظار المتابعة اليوم!`, '#fef9c3') : ''}<div class="grid md:grid-cols-3 gap-4"><div class="pro-card h-fit">${title('chat', 'تسجيل استفسار')}<form method="post" class="space-y-2">
  <input name="name" class="pro-input" placeholder="الاسم"><div class="flex gap-2"><input name="phone" class="pro-input" placeholder="تلفون" dir="ltr"><input name="insta_user" class="pro-input" placeholder="@انستا" dir="ltr"></div>
  <select name="city" class="pro-input">${options(CITIES)}</select><input name="interest" class="pro-input" placeholder="المطلوب شنو؟"><input name="follow_up_date" type="date" class="pro-input" value="${today(2)}">
  <textarea name="notes" class="pro-input" placeholder="ملاحظات"></textarea><button name="add_inq" class="pro-btn w-full">${icon('save')} حفظ للمتابعة</button></form></div>
  <div class="md:col-span-2 pro-card">${title('chat', `الاستفسارات (${list.length})`)}${table(['العميل', 'الاهتمام', 'المتابعة', 'الحالة', ''], list.map((r) => html`<tr style="${late(r) ? 'background:#fefce8' : ''}"><td><b>${r.name || '—'}</b><br><small dir="ltr" class="text-violet-600">${r.insta_user} ${r.phone}</small></td><td class="text-sm">${r.interest}</td><td class="text-xs">${r.follow_up_date}</td><td>${badge(r.status, r.status === 'تم الشراء' ? 'b-green' : r.status === 'لم يتم الشراء' ? 'b-red' : 'b-blue')}</td>
  <td><form method="post" class="flex gap-2"><button name="done" value="${r.id}" title="تم الشراء" class="text-green-600">${ic('check')}</button><button name="lost" value="${r.id}" title="لم يتم الشراء" class="text-red-600">${ic('x')}</button></form></td></tr>`))}</div></div>`;
}

export async function stock_broadcast({ db, sid, url }) {
  const low = await db.all('SELECT * FROM products WHERE store_id=? AND (stock_cairo+stock_portsudan+stock_riyadh)<5 ORDER BY (stock_cairo+stock_portsudan+stock_riyadh)', sid);
  const city = url.searchParams.get('city') || '', trust = url.searchParams.get('trust') || '';
  const msg = url.searchParams.get('msg') ?? 'سلام، وصل جديد عندنا 🔥 متوفر بكمية محدودة!';
  const targets = await db.all("SELECT * FROM customers WHERE store_id=?1 AND (?2='' OR city=?2) AND (?3='' OR trust=?3)", sid, city, trust);
  return html`<div class="grid md:grid-cols-2 gap-4"><div class="pro-card">${title('alert', `تنبيه المخزون (${low.length} صنف على وشك يخلص)`)}
  ${low.length ? low.map((p) => html`<div class="flex justify-between items-center border-b py-2 text-sm"><div><b>${p.name}</b><div class="text-xs text-slate-500">🇪🇬 ${p.stock_cairo} • 🇸🇩 ${p.stock_portsudan} • 🇸🇦 ${p.stock_riyadh}</div></div>${badge(`${p.stock_cairo + p.stock_portsudan + p.stock_riyadh} بس`, 'b-amber')}</div>`) : html`<div class="text-green-700">${ic('check')} ما في صنف مهدد</div>`}</div>
  <div class="pro-card">${title('megaphone', 'بث واتساب للعروض')}<form><input type="hidden" name="page" value="stock_broadcast"><div class="grid grid-cols-2 gap-2 mb-2">
  <select name="city" class="pro-input" onchange="this.form.submit()"><option value="">كل المدن</option>${options(CITIES, city)}</select><select name="trust" class="pro-input" onchange="this.form.submit()"><option value="">كل الثقة</option>${options(TRUST, trust)}</select></div>
  <div class="text-sm mb-1">${ic('target')} المستهدفين: <b>${targets.length}</b> عميل</div><textarea name="msg" class="pro-input" rows="2">${msg}</textarea><button class="pro-btn w-full mt-2">${icon('pencil')} تجهيز الرسالة</button></form>
  <div class="mt-2 max-h-60 overflow-auto text-sm">${targets.slice(0, 50).map((t) => html`<div class="flex justify-between border-b py-1"><span>${t.name} <small class="text-slate-400">${t.city}</small></span>${t.phone ? html`<a href="https://wa.me/${digits(t.phone)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" class="text-green-700 font-bold">إرسال</a>` : html`<span class="text-slate-300">لا رقم</span>`}</div>`)}</div></div></div>`;
}

export async function guide() {
  const shots = [['01-login', 'الدخول'], ['02-dashboard', 'الداشبورد'], ['03-customers', 'العملاء'], ['04-products', 'المنتجات'], ['05-orders', 'الطلبات'], ['06-reports', 'التقارير']];
  const steps = [['إضافة العملاء', 'الاسم + التلفون + يوزر انستا + المدينة.'], ['إضافة المنتجات', 'اسم الجهاز + السعر + مخزون كل مدينة.'], ['تسجيل الطلب', 'العميل + المنتج + الإجمالي + المندوب.'],
    ['تأكيد الدفع', 'طريقة الدفع + رقم الإشعار. الرقم المكرر بيطلع تحذير.'], ['الفاتورة', 'من صفحة الطلبات افتح الطلب، ثم واتساب للعميل أو طباعة.'], ['مراجعة آخر اليوم', 'التقارير والجرد والديون.']];
  return html`<div class="max-w-3xl mx-auto"><div class="pro-card text-center mb-4" style="background:linear-gradient(135deg,#0f172a,#7c3aed);color:#fff;border:none"><h2 class="font-extrabold text-2xl">كيف يشتغل Sudan Stores CRM؟</h2></div>
  <div class="pro-card mb-4"><video controls preload="metadata" class="w-full rounded-2xl" style="max-height:420px"><source src="/screenshots/sudan-stores-crm-tour.mp4" type="video/mp4"></video></div>
  <div class="pro-card mb-4"><div class="grid grid-cols-2 md:grid-cols-3 gap-3">${shots.map(([f, t]) => html`<a href="/screenshots/${f}.png" target="_blank" class="border rounded-2xl overflow-hidden block"><img src="/screenshots/${f}.png" loading="lazy" class="w-full h-36 object-cover object-top"><div class="text-center text-xs font-bold p-2">${t}</div></a>`)}</div></div>
  ${steps.map(([t, d], i) => html`<div class="pro-card mb-3"><div class="font-extrabold text-lg mb-1">${i + 1}. ${t}</div><div class="text-sm text-slate-600">${d}</div></div>`)}</div>`;
}

export async function exportFile({ db, sid, url }) {
  const map = {
    customers: ['SELECT id,name,phone,phone2,insta_user,city,address,trust,created_at FROM customers WHERE store_id=? ORDER BY id DESC', ['#', 'الاسم', 'تلفون 1', 'تلفون 2', 'انستا', 'المدينة', 'العنوان', 'الثقة', 'التاريخ'], 'عملاء المتجر'],
    orders: ['SELECT o.order_no,c.name,c.phone,o.city,o.total,o.currency,o.status,o.source,o.created_at FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE o.store_id=? ORDER BY o.id DESC', ['رقم الطلب', 'العميل', 'التلفون', 'المدينة', 'الإجمالي', 'العملة', 'الحالة', 'المصدر', 'التاريخ'], 'الطلبات'],
    products: ['SELECT id,name,category,price,currency,stock_cairo,stock_portsudan,stock_riyadh FROM products WHERE store_id=? ORDER BY id DESC', ['#', 'المنتج', 'الفئة', 'السعر', 'العملة', 'قاهرة', 'بورتسودان', 'الرياض'], 'المنتجات'],
  };
  const type = Object.hasOwn(map, url.searchParams.get('type')) ? url.searchParams.get('type') : 'orders';
  const [sql, heads, name] = map[type];
  const rows = await db.all(sql, sid);
  // أرقام التلفونات كنص عشان إكسل ما يحولها
  const cell = (v) => /^\+?\d{7,15}$/.test(String(v ?? '').trim()) ? html`<td style="mso-number-format:'\@'">${v}</td>` : html`<td>${v}</td>`;
  const doc = html`<html><head><meta charset="UTF-8"></head><body><table border="1"><tr><th colspan="${heads.length}">${name} — Sudan Stores CRM</th></tr><tr>${heads.map((h) => html`<th>${h}</th>`)}</tr>${rows.map((r) => html`<tr>${Object.values(r).map(cell)}</tr>`)}</table></body></html>`;
  return new Response('\ufeff' + doc, { headers: { 'content-type': 'application/vnd.ms-excel; charset=utf-8', 'content-disposition': `attachment; filename=${type}.xls` } });
}

// ===== صفحات عامة للزبون =====
export async function shop({ db, url }) {
  const id = toNum(url.searchParams.get('store'));
  const store = await db.first('SELECT * FROM stores WHERE id=?', id);
  if (!store) return html`<div class="pro-card text-center">المتجر غير موجود</div>`;
  const list = await db.all('SELECT * FROM products WHERE store_id=? ORDER BY id DESC', id);
  return html`<div class="pro-card text-center mb-4"><h2 class="font-extrabold text-2xl">${store.name}</h2><div class="text-sm" dir="ltr">${store.insta_user} • ${store.city}</div></div>
  <div class="grid grid-cols-2 md:grid-cols-3 gap-3">${list.map((p) => html`<div class="pro-card text-center"><b class="text-sm">${p.name}</b><div class="text-xs text-slate-500">${p.category} • ${p.size_info}</div><div class="font-extrabold text-violet-700">${num(p.price)} ${p.currency}</div>${p.stock_cairo + p.stock_portsudan + p.stock_riyadh > 0 ? badge('متوفر', 'b-green') : badge('خلص مؤقتاً', 'b-red')}</div>`)}</div>`;
}

export async function track({ db, url }) {
  const code = (url.searchParams.get('code') || '').trim();
  const o = code ? await db.first('SELECT o.status,o.total,o.currency,s.name AS sname FROM orders o LEFT JOIN stores s ON s.id=o.store_id WHERE o.order_no=?', code) : null;
  return html`<div class="pro-card w-full max-w-lg mx-auto text-center">${title('box', 'تتبع الطلب')}
  <form class="flex gap-2 mb-4"><input type="hidden" name="page" value="track"><input name="code" value="${code}" class="pro-input" placeholder="ORD-2026-0001" dir="ltr"><button class="pro-btn">تتبع</button></form>
  ${code && !o ? badge('ما لقينا الطلب دا', 'b-red') : ''}${o ? html`<div class="mb-2"><b>${o.sname}</b> • ${num(o.total)} ${o.currency}</div>${badge(`الحالة: ${o.status}`, o.status === 'ملغي' ? 'b-red' : 'b-green')}` : ''}</div>`;
}
