// الداشبورد، العملاء، المنتجات، الطلبات، الفاتورة
import { html, raw, icon, ic, num, toNum, digits, options, badge, trustClass, title, flash, empty, table, STATUSES, CITIES, CURRENCIES, TRUST } from '../lib.js';

const TOTAL_STOCK = '(stock_cairo+stock_portsudan+stock_riyadh)';
const exportBtn = (type) => html`<a href="?page=export&type=${type}" class="btn-excel">${icon('download')} إكسل</a>`;

export async function dashboard({ db, sid }) {
  const count = (t, extra = '') => db.value(`SELECT COUNT(*) FROM ${t} WHERE store_id=?${extra}`, sid);
  const orders = await count('orders'), fresh = await count('orders', " AND status='جديد'");
  const customers = await count('customers'), products = await count('products');
  const paid = await db.value("SELECT COALESCE(SUM(amount),0) FROM payments WHERE store_id=? AND status='مؤكد'", sid);
  const low = await count('products', ` AND ${TOTAL_STOCK}<5`);
  const due = await count('inquiries', " AND status='جديد' AND follow_up_date<=date('now','+2 hours')");
  const debt = await db.value(`SELECT COALESCE(SUM(MAX(o.total-COALESCE((SELECT SUM(amount) FROM payments p WHERE p.order_id=o.id AND p.status='مؤكد'),0),0)),0)
    FROM orders o WHERE o.store_id=? AND o.status NOT IN ('ملغي','تم التسليم')`, sid);
  const latest = await db.all('SELECT o.*, c.name AS cname FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE o.store_id=? ORDER BY o.id DESC LIMIT 8', sid);
  const alerts = [
    fresh > 0 && html`${ic('plus-circle')} عندك <b>${fresh}</b> طلب جديد ما اتأكد — <a class="underline font-bold" href="?page=orders">مراجعتها الآن</a>`,
    low > 0 && html`${ic('alert')} <b>${low}</b> صنف على وشك يخلص — <a class="underline font-bold" href="?page=stock_broadcast">عرض المخزون</a>`,
    due > 0 && html`${ic('clock')} <b>${due}</b> عميل في انتظار المتابعة اليوم — <a class="underline font-bold" href="?page=inquiries">المتابعة</a>`,
    debt > 0 && html`${ic('cash')} ديون غير محصلة <b>${num(debt)}</b> عند العملاء — <a class="underline font-bold" href="?page=debts">متابعة التحصيل</a>`,
  ].filter(Boolean);
  const stats = [['الطلبات', orders, 's-violet', 'box'], ['طلبات جديدة', fresh, 's-amber', 'plus-circle'], ['العملاء', customers, 's-pink', 'users'], ['المنتجات', products, 's-cyan', 'bag'], ['المتحصل', paid, 's-green', 'cash']];
  return html`${alerts.length ? html`<div class="pro-card mb-4" style="background:#fffbeb;border-right:4px solid #f59e0b">${alerts.map((a) => html`<div class="text-sm py-1">${a}</div>`)}</div>` : ''}
  <div class="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">${stats.map(([t, v, c, i]) => html`<div class="pro-card flex items-center gap-3"><div class="stat-ic ${c}">${icon(i)}</div><div><div class="text-xl font-extrabold">${num(v)}</div><div class="text-xs text-slate-500">${t}</div></div></div>`)}</div>
  <div class="grid md:grid-cols-3 gap-4"><div class="pro-card md:col-span-2">${title('box', 'أحدث الطلبات')}
  ${table(['رقم', 'العميل', 'المبلغ', 'الحالة'], latest.length ? latest.map((r) => html`<tr><td class="font-bold">${r.order_no}<br><small class="text-slate-400">${r.city}</small></td><td>${r.cname}</td><td>${r.total} ${r.currency}</td><td>${badge(r.status, 'b-violet')}</td></tr>`) : empty(4, 'لسه ما في طلبات — البداية بإضافة عميل ومنتج'))}</div>
  <div class="pro-card">${title('plus', 'إجراءات سريعة')}<div class="grid gap-2">
  <a href="?page=customers" class="pro-btn flex items-center justify-center gap-2">${icon('user-plus')} عميل جديد</a>
  <a href="?page=orders" class="pro-card qa-item">${icon('box')} طلب جديد</a><a href="?page=products" class="pro-card qa-item">${icon('bag')} منتج جديد</a></div></div></div>`;
}

export async function customers({ db, sid, url, form }) {
  let note = '';
  if (form?.has('add_customer')) {
    const f = (k) => (form.get(k) || '').trim();
    await db.run('INSERT INTO customers(store_id,name,phone,phone2,insta_user,city,address,trust,notes) VALUES(?,?,?,?,?,?,?,?,?)',
      sid, f('name'), f('phone'), f('phone2'), f('insta_user'), f('city'), f('address'), f('trust'), f('notes'));
    note = flash(html`${ic('check')} تمت إضافة العميل بنجاح`);
  }
  const q = url.searchParams.get('q') || '';
  const list = q
    ? await db.all('SELECT * FROM customers WHERE store_id=? AND (name LIKE ? OR phone LIKE ? OR insta_user LIKE ?) ORDER BY id DESC', sid, `%${q}%`, `%${q}%`, `%${q}%`)
    : await db.all('SELECT * FROM customers WHERE store_id=? ORDER BY id DESC LIMIT 100', sid);
  const dup = (p) => p && list.filter((c) => c.phone === p).length > 1;
  return html`${note}<div class="grid md:grid-cols-3 gap-4"><div class="pro-card h-fit">${title('user-plus', 'عميل جديد')}
  <form method="post" class="space-y-2">
  <input name="name" class="pro-input" placeholder="الاسم *" required><input name="phone" class="pro-input" placeholder="تلفون (249/20/966)" dir="ltr">
  <input name="phone2" class="pro-input" placeholder="تلفون بديل" dir="ltr"><input name="insta_user" class="pro-input" placeholder="يوزر انستا @..." dir="ltr">
  <select name="city" class="pro-input">${options(CITIES)}</select><input name="address" class="pro-input" placeholder="العنوان بالتفصيل">
  <select name="trust" class="pro-input">${options(TRUST, 'جديد')}</select><textarea name="notes" class="pro-input" placeholder="ملاحظات"></textarea>
  <button name="add_customer" class="pro-btn w-full">${icon('save')} حفظ بيانات العميل</button></form></div>
  <div class="md:col-span-2 pro-card"><form class="flex gap-2 mb-3"><input name="page" type="hidden" value="customers"><input name="q" value="${q}" class="pro-input" placeholder="بحث بالاسم / الرقم / انستا"><button class="pro-btn">${icon('search')} بحث</button>${exportBtn('customers')}</form>
  ${table(['العميل', 'التواصل', 'المدينة', 'الثقة', ''], list.length ? list.map((c) => html`<tr><td class="font-bold"><a href="?page=customer_view&id=${c.id}">${c.name}</a>${dup(c.phone) ? badge(' مكرر', 'b-amber') : ''}</td>
  <td><span dir="ltr">${c.phone}</span><br><small dir="ltr" class="text-violet-600">${c.insta_user}</small></td><td>${c.city}</td><td>${badge(c.trust, trustClass(c.trust))}</td>
  <td><a class="pro-btn !py-1 !px-3 text-sm" href="?page=orders&customer_id=${c.id}">+ طلب</a></td></tr>`) : empty(5, 'لا يوجد عملاء — ممكن إضافة أول عميل'))}</div></div>`;
}

export async function customer_view({ db, sid, url, form }) {
  const id = toNum(url.searchParams.get('id'));
  if (form?.has('upd_trust')) await db.run('UPDATE customers SET trust=? WHERE id=? AND store_id=?', form.get('trust'), id, sid);
  const c = await db.first('SELECT * FROM customers WHERE id=? AND store_id=?', id, sid);
  if (!c) return html`<div class="pro-card">العميل غير موجود</div>`;
  const orders = await db.all('SELECT * FROM orders WHERE customer_id=? AND store_id=? ORDER BY id DESC', id, sid);
  const box = (v, t) => html`<div class="bg-slate-50 rounded-xl p-2"><div class="font-extrabold">${v}</div><div class="text-xs">${t}</div></div>`;
  return html`<div class="grid md:grid-cols-3 gap-4"><div class="pro-card h-fit text-center">
  <h2 class="font-extrabold text-lg">${c.name}</h2><div class="text-sm text-violet-600" dir="ltr">${c.insta_user}</div><div class="text-sm" dir="ltr">${c.phone}</div>
  <div class="text-sm text-slate-500">${c.city} — ${c.address}</div><div class="my-2">${badge(c.trust, trustClass(c.trust))}</div>
  <form method="post" class="flex gap-2"><select name="trust" class="pro-input">${options(TRUST, c.trust)}</select><button name="upd_trust" class="pro-btn">حفظ</button></form>
  <div class="grid grid-cols-3 gap-2 mt-3">${box(orders.length, 'طلب')}${box(num(orders.reduce((s, o) => s + o.total, 0)), 'إجمالي')}${box(`${orders.filter((o) => o.status === 'تم التسليم').length} / ${orders.filter((o) => o.status === 'ملغي').length}`, 'سلم/لغي')}</div>
  <a href="?page=orders&customer_id=${id}" class="pro-btn w-full mt-3 block text-center">+ طلب جديد للعميل</a></div>
  <div class="md:col-span-2 pro-card">${title('box', `سجل الطلبات (${orders.length})`)}
  ${table(['رقم', 'إجمالي', 'الحالة', 'التاريخ', ''], orders.length ? orders.map((o) => html`<tr><td class="font-bold">${o.order_no}</td><td>${num(o.total)} ${o.currency}</td><td>${badge(o.status, 'b-violet')}</td><td class="text-xs">${o.created_at}</td><td><a class="underline text-violet-700 text-sm" href="?page=invoice&id=${o.id}">فاتورة</a></td></tr>`) : empty(5, 'ما في طلبات لسه'))}</div></div>`;
}

export async function products({ db, sid, url, form }) {
  let note = '';
  if (form?.has('add_product')) {
    const f = (k) => (form.get(k) || '').trim();
    await db.run('INSERT INTO products(store_id,name,category,price,currency,size_info,stock_cairo,stock_portsudan,stock_riyadh) VALUES(?,?,?,?,?,?,?,?,?)',
      sid, f('name'), f('category'), toNum(f('price')), f('currency'), f('size_info'), toNum(f('stock_cairo')), toNum(f('stock_portsudan')), toNum(f('stock_riyadh')));
    note = flash(html`${ic('check')} تمت إضافة المنتج`);
  }
  const q = (url.searchParams.get('pq') || '').trim();
  const pg = Math.max(1, Math.floor(toNum(url.searchParams.get('p'))) || 1), off = (pg - 1) * 12;
  const list = q
    ? await db.all('SELECT * FROM products WHERE store_id=? AND (name LIKE ? OR category LIKE ?) ORDER BY id DESC LIMIT 12 OFFSET ?', sid, `%${q}%`, `%${q}%`, off)
    : await db.all('SELECT * FROM products WHERE store_id=? ORDER BY id DESC LIMIT 12 OFFSET ?', sid, off);
  const stock = (n, l) => html`<label class="text-xs">${l}<input name="${n}" type="number" value="0" class="pro-input"></label>`;
  const link = (n, t) => html`<a class="underline text-violet-700 text-sm" href="?page=products&p=${n}&pq=${q}">${t}</a>`;
  return html`${note}<div class="grid md:grid-cols-3 gap-4"><div class="pro-card h-fit">${title('bag', 'منتج جديد')}
  <form method="post" class="space-y-2"><input name="name" class="pro-input" placeholder="اسم المنتج * مثلا: آيفون 15 برو ماكس" required>
  <select name="category" class="pro-input">${options(['هواتف', 'إكسسوارات', 'لابتوبات', 'أجهزة لوحية', 'ساعات ذكية', 'أخرى'])}</select>
  <div class="flex gap-2"><input name="price" type="number" step="0.01" class="pro-input" placeholder="السعر"><select name="currency" class="pro-input">${options(CURRENCIES)}</select></div>
  <input name="size_info" class="pro-input" placeholder="المواصفات: 256GB — أسود">
  <div class="grid grid-cols-3 gap-2">${stock('stock_cairo', '🇪🇬 قاهرة')}${stock('stock_portsudan', '🇸🇩 بورتسودان')}${stock('stock_riyadh', '🇸🇦 الرياض')}</div>
  <button name="add_product" class="pro-btn w-full">${icon('save')} حفظ المنتج</button></form></div>
  <div class="md:col-span-2 pro-card"><div class="flex gap-2 mb-3 items-center flex-wrap"><form class="flex gap-2 flex-1"><input type="hidden" name="page" value="products"><input name="pq" value="${q}" class="pro-input" placeholder="بحث..."><button class="pro-btn">${icon('search')} بحث</button></form>${exportBtn('products')}</div>
  <div class="grid md:grid-cols-2 gap-3">${list.length ? list.map((p) => { const t = p.stock_cairo + p.stock_portsudan + p.stock_riyadh; return html`<div class="border rounded-2xl p-3 hover:shadow-lg transition">
  <div class="flex justify-between items-start"><b>${p.name}</b>${badge(`${t} قطعة`, t === 0 ? 'b-red' : t < 5 ? 'b-amber' : 'b-green')}</div>
  <div class="text-xs text-slate-500">${p.category} • ${p.size_info}</div><div class="font-extrabold text-violet-700 mt-1">${num(p.price)} ${p.currency}</div>
  <div class="text-xs mt-1">🇪🇬 ${p.stock_cairo} • 🇸🇩 ${p.stock_portsudan} • 🇸🇦 ${p.stock_riyadh}</div></div>`; }) : html`<div class="text-slate-400">لا توجد منتجات</div>`}</div>
  <div class="flex gap-4 mt-3">${pg > 1 ? link(pg - 1, 'السابق') : ''}${list.length === 12 ? link(pg + 1, 'التالي') : ''}</div></div></div>`;
}

export async function orders({ db, sid, url, form }) {
  let note = '';
  if (form?.has('add_order')) {
    const cid = toNum(form.get('customer_id'));
    if (!await db.first('SELECT id FROM customers WHERE id=? AND store_id=?', cid, sid)) note = flash('اختار عميل من القائمة', '#fee2e2');
    else {
      const next = await db.value('SELECT COALESCE(MAX(id),0)+1 FROM orders');
      const no = `ORD-${new Date().getUTCFullYear()}-${String(next).padStart(4, '0')}`;
      const agent = toNum(form.get('agent_id')) || null;
      const meta = await db.run('INSERT INTO orders(store_id,order_no,customer_id,city,total,currency,status,source,agent_id) VALUES(?,?,?,?,?,?,?,?,?)',
        sid, no, cid, form.get('city'), toNum(form.get('total')), form.get('currency'), 'جديد', form.get('source'), agent);
      const p = await db.first('SELECT id,price FROM products WHERE id=? AND store_id=?', toNum(form.get('product_id')), sid);
      if (p) await db.run('INSERT INTO order_items(order_id,product_id,qty,price) VALUES(?,?,?,?)', meta.last_row_id, p.id, toNum(form.get('qty')) || 1, p.price);
      note = flash(html`${ic('check')} تم إنشاء الطلب <b>${no}</b> بنجاح`);
    }
  }
  const status = form?.get('set_status');
  if (STATUSES.includes(status)) {
    await db.run('UPDATE orders SET status=? WHERE id=? AND store_id=?', status, toNum(form.get('id')), sid);
    note = flash(html`${ic('refresh')} تم تحديث الحالة لـ <b>${status}</b>`, '#eff6ff');
  }
  const cust = await db.all('SELECT * FROM customers WHERE store_id=? ORDER BY id DESC', sid);
  const prods = await db.all('SELECT * FROM products WHERE store_id=? ORDER BY id DESC', sid);
  const agents = await db.all('SELECT * FROM delivery_agents WHERE store_id=?', sid);
  const pre = toNum(url.searchParams.get('customer_id'));
  const q = (url.searchParams.get('oq') || '').trim(), like = `%${q}%`;
  const base = 'SELECT o.*, c.name AS cname, c.phone AS cphone FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE o.store_id=?';
  const list = q ? await db.all(`${base} AND (o.order_no LIKE ? OR c.name LIKE ? OR c.phone LIKE ?) ORDER BY o.id DESC LIMIT 100`, sid, like, like, like)
    : await db.all(`${base} ORDER BY o.id DESC LIMIT 100`, sid);
  const colors = { 'جديد': 'b-blue', 'مؤكد': 'b-violet', 'تم التسليم': 'b-green', 'ملغي': 'b-red' };
  return html`${note}<div class="grid md:grid-cols-3 gap-4 mb-4"><div class="pro-card h-fit">${title('box', 'طلب جديد')}<form method="post" class="space-y-2">
  <select name="customer_id" class="pro-input" required><option value="">— اختيار العميل —</option>${cust.map((c) => html`<option value="${c.id}" ${pre === c.id ? raw('selected') : ''}>${c.name} - ${c.phone}</option>`)}</select>
  <select name="product_id" class="pro-input"><option value="">— المنتج —</option>${prods.map((p) => html`<option value="${p.id}">${p.name} (${p.price})</option>`)}</select>
  <div class="flex gap-2"><input name="qty" type="number" min="1" value="1" class="pro-input"><input name="total" type="number" step="0.01" class="pro-input" placeholder="الإجمالي *" required></div>
  <div class="flex gap-2"><select name="city" class="pro-input">${options(CITIES)}</select><select name="currency" class="pro-input">${options(CURRENCIES)}</select></div>
  <div class="flex gap-2"><select name="source" class="pro-input">${options(['انستا', 'واتساب', 'تيك توك', 'مباشر'])}</select><select name="agent_id" class="pro-input"><option value="">— المندوب —</option>${agents.map((a) => html`<option value="${a.id}">${a.name}</option>`)}</select></div>
  <button name="add_order" class="pro-btn w-full">${icon('rocket')} إنشاء الطلب</button></form></div>
  <div class="md:col-span-2 pro-card"><div class="flex gap-2 mb-3 items-center flex-wrap"><form class="flex gap-2 flex-1"><input type="hidden" name="page" value="orders"><input name="oq" value="${q}" class="pro-input" placeholder="برقم الطلب / اسم / تلفون"><button class="pro-btn">${icon('search')} بحث</button></form>${exportBtn('orders')}</div>
  ${table(['رقم', 'العميل', 'إجمالي', 'الحالة', 'تحكم'], list.length ? list.map((o) => html`<tr><td class="font-bold"><a class="underline" href="?page=invoice&id=${o.id}">${o.order_no}</a><br><small class="text-slate-400">${o.city} • ${o.source}</small></td>
  <td>${o.cname}<br><small dir="ltr">${o.cphone}</small></td><td class="font-bold">${o.total} ${o.currency}</td><td>${badge(o.status, colors[o.status] || 'b-amber')}</td>
  <td><form method="post"><input type="hidden" name="id" value="${o.id}"><select name="set_status" class="pro-input !py-1" onchange="this.form.submit()"><option value="">— تغيير —</option>${options(STATUSES)}</select></form></td></tr>`) : empty(5, 'لا توجد طلبات'))}</div></div>`;
}

export async function invoice({ db, sid, url, store }) {
  const id = toNum(url.searchParams.get('id'));
  const o = await db.first(`SELECT o.*, c.name AS cname, c.phone AS cphone, c.address AS caddr, a.name AS aname FROM orders o
    LEFT JOIN customers c ON c.id=o.customer_id LEFT JOIN delivery_agents a ON a.id=o.agent_id WHERE o.id=? AND o.store_id=?`, id, sid);
  if (!o) return html`<div class="pro-card">الطلب غير موجود</div>`;
  const items = await db.all('SELECT oi.*, p.name AS pname FROM order_items oi LEFT JOIN products p ON p.id=oi.product_id WHERE oi.order_id=?', id);
  const msg = `سلام ${o.cname} من ${store?.name || ''} — طلبك ${o.order_no} بمبلغ ${o.total} ${o.currency} وحالتو: ${o.status}. شكراً لثقتك`;
  return html`<style>@media print{aside,.no-print{display:none!important}body{background:#fff}}</style><div class="pro-card max-w-2xl mx-auto">
  <div class="flex justify-between items-start mb-4"><div>${title('receipt', `فاتورة ${o.order_no}`)}<div class="text-sm text-slate-500">${store?.name} • ${store?.insta_user}</div></div>
  <div class="text-left text-sm"><div>${ic('calendar')} ${o.created_at}</div>${badge(o.status, 'b-violet')}</div></div>
  <div class="bg-slate-50 rounded-xl p-3 mb-3 text-sm grid grid-cols-2 gap-2"><div>${ic('user')} العميل: <b>${o.cname}</b></div><div>${ic('phone')} <span dir="ltr">${o.cphone}</span></div>
  <div>${ic('building')} ${o.city} — ${o.caddr}</div><div>${ic('truck')} المندوب: ${o.aname || '—'}</div></div>
  ${table(['الصنف', 'كمية', 'سعر', 'إجمالي'], items.length ? items.map((i) => html`<tr><td>${i.pname || 'منتج'}</td><td>${i.qty}</td><td>${num(i.price)}</td><td>${num(i.price * i.qty)}</td></tr>`) : empty(4, 'صنف واحد — الإجمالي بالأسفل'))}
  <div class="text-left font-extrabold text-xl my-4">الإجمالي: ${num(o.total)} ${o.currency}</div>
  <div class="flex gap-2 no-print"><button onclick="window.print()" class="pro-btn flex-1">${icon('printer')} طباعة</button>
  <a href="https://wa.me/${digits(o.cphone)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" class="pro-btn flex-1 text-center">${icon('message-circle')} واتساب للعميل</a>
  <a href="?page=orders" class="pro-card flex-1 text-center font-bold">رجوع</a></div></div>`;
}
