// المدفوعات، الديون، المصاريف، الجرد، التقارير، الاشتراك
import { html, icon, ic, num, toNum, today, options, badge, title, flash, empty, table, CURRENCIES, PAY_METHODS } from '../lib.js';

const addPayment = (db, sid, orderId, method, amount, currency, receipt, status) =>
  db.run('INSERT INTO payments(store_id,order_id,method,amount,currency,receipt_no,status) VALUES(?,?,?,?,?,?,?)', sid, orderId, method, amount, currency, receipt, status);

export async function payments({ db, sid, form }) {
  let note = '';
  if (form?.has('add_pay')) {
    const oid = toNum(form.get('order_id')), rc = (form.get('receipt_no') || '').trim();
    if (!await db.first('SELECT id FROM orders WHERE id=? AND store_id=?', oid, sid)) note = flash('الطلب غير موجود', '#fee2e2');
    else {
      const dup = rc && await db.first('SELECT o.order_no FROM payments p LEFT JOIN orders o ON o.id=p.order_id WHERE p.receipt_no=? AND p.store_id=? LIMIT 1', rc, sid);
      await addPayment(db, sid, oid, form.get('method'), toNum(form.get('amount')), form.get('currency'), rc, form.get('status'));
      note = html`${dup ? flash(html`${ic('alert')} <b>تحذير احتيال!</b> رقم الإشعار <b dir="ltr">${rc}</b> مستخدم قبل كدا في طلب <b>${dup.order_no}</b>. راجع بنكك قبل التأكيد.`, '#fee2e2') : ''}${flash(html`${ic('check')} تم تسجيل الدفعة`)}`;
    }
  }
  const orders = await db.all('SELECT id,order_no FROM orders WHERE store_id=? ORDER BY id DESC', sid);
  const list = await db.all('SELECT p.*, o.order_no FROM payments p LEFT JOIN orders o ON o.id=p.order_id WHERE p.store_id=? ORDER BY p.id DESC LIMIT 100', sid);
  return html`${note}<div class="grid md:grid-cols-3 gap-4"><div class="pro-card h-fit">${title('card', 'تسجيل دفعة')}<form method="post" class="space-y-2">
  <select name="order_id" class="pro-input" required>${orders.map((o) => html`<option value="${o.id}">${o.order_no}</option>`)}</select>
  <select name="method" class="pro-input">${options(PAY_METHODS)}</select>
  <div class="flex gap-2"><input name="amount" type="number" step="0.01" class="pro-input" placeholder="المبلغ *" required><select name="currency" class="pro-input">${options(CURRENCIES)}</select></div>
  <input name="receipt_no" class="pro-input" placeholder="رقم الإشعار / العملية" dir="ltr">
  <select name="status" class="pro-input">${options(['ما مؤكد', 'مؤكد', 'مزور مشكوك'])}</select>
  <button name="add_pay" class="pro-btn w-full">${icon('save')} حفظ الدفعة</button></form></div>
  <div class="md:col-span-2 pro-card">${title('card', 'المدفوعات')}${table(['الطلب', 'الطريقة', 'المبلغ', 'الإشعار', 'الحالة'], list.length ? list.map((p) => html`<tr><td class="font-bold">${p.order_no}</td><td>${p.method}</td><td>${p.amount} ${p.currency}</td><td dir="ltr">${p.receipt_no}</td><td>${badge(p.status, p.status === 'مؤكد' ? 'b-green' : p.status === 'مزور مشكوك' ? 'b-red' : 'b-amber')}</td></tr>`) : empty(5, 'لا توجد مدفوعات'))}</div></div>`;
}

export async function debts({ db, sid, form }) {
  let note = '';
  if (form?.has('pay_debt')) {
    const oid = toNum(form.get('order_id'));
    const o = await db.first('SELECT currency FROM orders WHERE id=? AND store_id=?', oid, sid);
    if (o && toNum(form.get('amount')) > 0) {
      await addPayment(db, sid, oid, 'بنكك', toNum(form.get('amount')), o.currency, form.get('receipt_no'), 'مؤكد');
      note = flash(html`${ic('check')} اتسجلت الدفعة`);
    }
  }
  const rows = await db.all(`SELECT o.*, c.name AS cname, c.phone AS cphone, COALESCE((SELECT SUM(amount) FROM payments p WHERE p.order_id=o.id AND p.status='مؤكد'),0) AS paid
    FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE o.store_id=? AND o.status NOT IN ('ملغي','تم التسليم') ORDER BY o.id DESC`, sid);
  const list = rows.filter((r) => r.total - r.paid > 0.01);
  return html`${note}<div class="pro-card mb-4 text-center" style="background:linear-gradient(135deg,#b91c1c,#f59e0b);color:#fff;border:none"><div class="text-sm">${ic('cash')} إجمالي الديون العالقة عند العملاء</div><div class="text-3xl font-extrabold">${num(list.reduce((s, r) => s + r.total - r.paid, 0))}</div><div class="text-xs">في ${list.length} طلب</div></div>
  <div class="pro-card">${title('clipboard', `طلبات عليها باقي (${list.length})`)}${table(['الطلب/العميل', 'الإجمالي', 'المدفوع', 'الباقي', 'السداد'], list.length ? list.map((r) => { const left = r.total - r.paid; return html`<tr><td><b>${r.order_no}</b><br><small>${r.cname} • <span dir="ltr">${r.cphone}</span></small></td><td>${num(r.total)}</td><td class="text-green-700">${num(r.paid)}</td><td class="font-extrabold text-red-600">${num(left)}</td>
  <td><form method="post" class="flex gap-1"><input type="hidden" name="order_id" value="${r.id}"><input name="amount" type="number" step="0.01" max="${left}" value="${left}" class="pro-input !w-24 !py-1"><input name="receipt_no" class="pro-input !w-24 !py-1" placeholder="إشعار" dir="ltr"><button name="pay_debt" class="pro-btn !py-1">${icon('check')}</button></form></td></tr>`; }) : empty(5, 'ما في ديون غير محصلة'))}</div>`;
}

export async function expenses({ db, sid, url, form }) {
  if (form?.has('add_exp')) await db.run('INSERT INTO expenses(store_id,title,category,amount,currency,exp_date,notes) VALUES(?,?,?,?,?,?,?)',
    sid, form.get('title'), form.get('category'), toNum(form.get('amount')), form.get('currency'), form.get('exp_date') || today(), form.get('notes'));
  if (form?.has('del')) await db.run('DELETE FROM expenses WHERE id=? AND store_id=?', toNum(form.get('del')), sid);
  const month = url.searchParams.get('m') || today().slice(0, 7);
  const sales = await db.value("SELECT COALESCE(SUM(total),0) FROM orders WHERE store_id=? AND status='تم التسليم' AND strftime('%Y-%m',created_at,'+2 hours')=?", sid, month);
  const list = await db.all("SELECT * FROM expenses WHERE store_id=? AND strftime('%Y-%m',exp_date)=? ORDER BY exp_date DESC", sid, month);
  const spent = list.reduce((s, r) => s + r.amount, 0);
  const card = (v, t, c) => html`<div class="pro-card"><div class="text-xl font-extrabold ${c}">${num(v)}</div><div class="text-xs">${t}</div></div>`;
  return html`<div class="grid grid-cols-3 gap-3 mb-4 text-center">${card(sales, 'مبيعات مسلمة', 'text-green-700')}${card(spent, 'مصاريف', 'text-red-600')}${card(sales - spent, `صافي الربح (${month})`, '')}</div>
  <div class="grid md:grid-cols-3 gap-4"><div class="pro-card h-fit">${title('receipt', 'مصروف جديد')}<form method="post" class="space-y-2">
  <input name="title" class="pro-input" placeholder="شنو؟ مثلا: شحن القاهرة" required><select name="category" class="pro-input">${options(['شحن', 'قماش/بضاعة', 'عمولة مندوب', 'إعلان', 'تغليف', 'أخرى'])}</select>
  <div class="flex gap-2"><input name="amount" type="number" step="0.01" class="pro-input" placeholder="المبلغ *" required><select name="currency" class="pro-input">${options(['SDG', 'EGP', 'SAR'])}</select></div>
  <input name="exp_date" type="date" class="pro-input" value="${today()}"><input name="notes" class="pro-input" placeholder="ملاحظات">
  <button name="add_exp" class="pro-btn w-full">${icon('save')} حفظ</button></form></div>
  <div class="md:col-span-2 pro-card"><form class="mb-2"><input type="hidden" name="page" value="expenses"><input type="month" name="m" value="${month}" class="pro-input !w-auto" onchange="this.form.submit()"></form>
  ${table(['التاريخ', 'البيان', 'الفئة', 'المبلغ', ''], list.map((r) => html`<tr><td class="text-xs">${r.exp_date}</td><td>${r.title}</td><td>${badge(r.category, '')}</td><td>${num(r.amount)}</td><td><form method="post"><button name="del" value="${r.id}" class="text-red-500" title="حذف">${ic('trash')}</button></form></td></tr>`))}</div></div>`;
}

export async function closing({ db, sid, url, store }) {
  const d = url.searchParams.get('d') || today();
  const day = "date(created_at,'+2 hours')=?";
  const o = await db.first(`SELECT COUNT(*) AS c, COALESCE(SUM(total),0) AS s FROM orders WHERE store_id=? AND ${day}`, sid, d) || { c: 0, s: 0 };
  const cash = await db.value(`SELECT COALESCE(SUM(amount),0) FROM payments WHERE store_id=? AND status='مؤكد' AND ${day}`, sid, d);
  const exp = await db.value('SELECT COALESCE(SUM(amount),0) FROM expenses WHERE store_id=? AND exp_date=?', sid, d);
  const by = await db.all(`SELECT status, COUNT(*) AS c FROM orders WHERE store_id=? AND ${day} GROUP BY status`, sid, d);
  const card = (t, v) => html`<div class="bg-slate-50 rounded-xl p-3">${t}<div class="font-extrabold text-xl">${v}</div></div>`;
  return html`<div class="pro-card mb-4 flex flex-wrap gap-3 items-center no-print"><form class="flex gap-2 items-center"><input type="hidden" name="page" value="closing"><b>${ic('calendar')} الجرد بتاع يوم:</b><input type="date" name="d" value="${d}" class="pro-input !w-auto" onchange="this.form.submit()"></form><button onclick="window.print()" class="pro-btn">${icon('printer')} طباعة التقفيل</button></div>
  <div class="pro-card max-w-2xl mx-auto text-center">${title('receipt', `تقفيل يوم ${d}`)}<div class="text-sm text-slate-500 mb-3">${store?.name}</div>
  <div class="grid grid-cols-2 gap-3 text-right">${card('طلبات اليوم', o.c)}${card('مبيعات اليوم', num(o.s))}${card('متحصل مؤكد', num(cash))}${card('مصاريف اليوم', num(exp))}</div>
  <div class="mt-3 text-sm">${by.map((r) => badge(`${r.status}: ${r.c}`, 'b-blue m-1'))}</div><div class="mt-3 font-extrabold">الصافي: ${num(cash - exp)}</div></div>`;
}

export async function reports({ db, sid, url }) {
  const month = url.searchParams.get('m') || today().slice(0, 7);
  const m = "strftime('%Y-%m',created_at,'+2 hours')";
  const monthly = await db.all(`SELECT ${m} AS m, COUNT(*) AS cnt, COALESCE(SUM(total),0) AS sum FROM orders WHERE store_id=? GROUP BY m ORDER BY m DESC LIMIT 6`, sid);
  const byCity = await db.all('SELECT city, COUNT(*) AS cnt, COALESCE(SUM(total),0) AS sum FROM orders WHERE store_id=? GROUP BY city ORDER BY cnt DESC', sid);
  const byStatus = await db.all('SELECT status, COUNT(*) AS cnt FROM orders WHERE store_id=? GROUP BY status', sid);
  const byAgent = await db.all('SELECT a.name, COUNT(o.id) AS cnt, COALESCE(SUM(o.total),0) AS sum FROM orders o LEFT JOIN delivery_agents a ON a.id=o.agent_id WHERE o.store_id=? GROUP BY a.name ORDER BY cnt DESC', sid);
  const bySource = await db.all('SELECT source, COUNT(*) AS cnt FROM orders WHERE store_id=? GROUP BY source', sid);
  const cur = await db.first(`SELECT COUNT(*) AS cnt, COALESCE(SUM(total),0) AS sum, COALESCE(SUM(status='ملغي'),0) AS x FROM orders WHERE store_id=? AND ${m}=?`, sid, month) || { cnt: 0, sum: 0, x: 0 };
  const collected = await db.value(`SELECT COALESCE(SUM(amount),0) FROM payments WHERE store_id=? AND status='مؤكد' AND ${m}=?`, sid, month);
  const max = Math.max(1, ...monthly.map((r) => r.sum));
  const rate = cur.cnt ? Math.round(cur.x / cur.cnt * 1000) / 10 : 0;
  return html`<div class="pro-card mb-4 flex flex-wrap items-center gap-3"><form class="flex gap-2 items-center"><input type="hidden" name="page" value="reports"><label class="font-bold text-sm">${ic('calendar')} الشهر:</label><input type="month" name="m" value="${month}" class="pro-input !w-auto" onchange="this.form.submit()"></form>
  <div class="flex gap-2 flex-wrap">${badge(`طلبات ${cur.cnt}`, 'b-violet')}${badge(`مبيعات ${num(cur.sum)}`, 'b-green')}${badge(`متحصل ${num(collected)}`, 'b-blue')}${badge(`ملغي ${rate}%`, rate > 20 ? 'b-red' : 'b-amber')}</div></div>
  <div class="grid md:grid-cols-2 gap-4"><div class="pro-card">${title('chart', 'المبيعات — آخر 6 شهور')}${monthly.length ? monthly.map((r) => html`<div class="mb-2"><div class="flex justify-between text-xs mb-1"><b>${r.m}</b><span>${r.cnt} طلب • ${num(r.sum)}</span></div><div class="h-3 bg-slate-100 rounded-full"><div class="h-3 rounded-full" style="width:${Math.max(4, r.sum / max * 100)}%;background:linear-gradient(90deg,#7c3aed,#ec4899)"></div></div></div>`) : html`<div class="text-slate-400 text-sm">لا توجد بيانات بعد</div>`}</div>
  <div class="pro-card">${title('building', 'حسب المدينة — وين العملاء؟')}${table(['المدينة', 'طلبات', 'إجمالي'], byCity.map((r) => html`<tr><td class="font-bold">${r.city || '—'}</td><td>${r.cnt}</td><td>${num(r.sum)}</td></tr>`))}</div>
  <div class="pro-card">${title('clipboard', 'حسب الحالة')}${byStatus.map((r) => html`<div class="flex justify-between mb-1"><span>${r.status}</span>${badge(r.cnt, r.status === 'تم التسليم' ? 'b-green' : r.status === 'ملغي' ? 'b-red' : 'b-blue')}</div>`)}
  <div class="mt-4">${title('phone', 'حسب المصدر')}</div>${bySource.map((r) => html`<div class="flex justify-between mb-1"><span>${r.source}</span><b>${r.cnt}</b></div>`)}</div>
  <div class="pro-card">${title('truck', 'أداء المناديب')}${table(['المندوب', 'طلبات', 'قيمة'], byAgent.map((r) => html`<tr><td>${r.name || 'بدون مندوب'}</td><td>${r.cnt}</td><td>${num(r.sum)}</td></tr>`))}</div></div>`;
}

export async function plans({ db, sid, form, store }) {
  let note = '';
  if (form?.has('do_sub')) {
    await db.run('INSERT INTO subscriptions(store_id,plan,amount,currency,receipt_no,pay_method) VALUES(?,?,?,?,?,?)',
      sid, form.get('plan'), toNum(form.get('amount')), form.get('currency'), form.get('receipt_no'), form.get('pay_method'));
    note = flash(html`${ic('check')} استلمنا طلبك! حنراجع إشعار بنكك ونفعّل اشتراكك.`);
  }
  const subs = await db.all('SELECT * FROM subscriptions WHERE store_id=? ORDER BY id DESC LIMIT 10', sid);
  const plan = (i, t, price, desc) => html`<div class="pro-card text-center"><div class="stat-ic s-violet mx-auto mb-2">${icon(i)}</div><h3 class="font-extrabold">${t}</h3><div class="text-2xl font-extrabold">${price}</div><div class="text-sm text-slate-500">${desc}</div></div>`;
  return html`${note}<div class="grid md:grid-cols-3 gap-4 mb-4">${plan('gift', 'تجريبي', 'مجاناً', '7 يوم • 30 طلب')}${plan('rocket', 'أساسي', '15,000 SDG/شهر', 'طلبات غير محدودة • مندوبين • تقارير')}${plan('crown', 'احترافي 3 شهور', '35,000 SDG', 'دعم واتساب خاص')}</div>
  <div class="grid md:grid-cols-2 gap-4"><div class="pro-card">${title('card', 'تجديد الاشتراك ببنكك')}<div class="text-sm bg-slate-50 p-3 rounded-xl mb-3">التحويل على: <b dir="ltr">2499 XXX XXXX</b> باسم فيصل</div>
  <form method="post" class="space-y-2"><select name="plan" class="pro-input"><option value="basic">أساسي - شهر (15,000)</option><option value="pro">احترافي - 3 شهور (35,000)</option></select>
  <div class="flex gap-2"><input name="amount" type="number" class="pro-input" placeholder="المبلغ المحوّل *" required><select name="currency" class="pro-input">${options(['SDG', 'EGP', 'SAR'])}</select></div>
  <select name="pay_method" class="pro-input">${options(['بنكك', 'فوري', 'تحويل مصر', 'تحويل السعودية'])}</select><input name="receipt_no" class="pro-input" placeholder="رقم الإشعار / العملية *" required dir="ltr">
  <button name="do_sub" class="pro-btn w-full">${icon('send')} إرسال طلب التفعيل</button></form></div>
  <div class="pro-card">${title('receipt', 'سجل اشتراكاتك')}<div class="text-sm mb-2">متجرك: <b>${store?.name}</b> • الخطة: <b>${store?.plan}</b></div>${table(['الخطة', 'المبلغ', 'الإشعار', 'الحالة'], subs.length ? subs.map((s) => html`<tr><td>${s.plan}</td><td>${s.amount} ${s.currency}</td><td dir="ltr">${s.receipt_no}</td><td>${badge(s.status, s.status === 'active' ? 'b-green' : 'b-amber')}</td></tr>`) : empty(4, 'لا توجد اشتراكات بعد'))}</div></div>`;
}
