import { database, html } from './lib.js';
import { appPage, publicPage } from './layout.js';
import * as main from './pages/main.js';
import * as money from './pages/money.js';
import * as other from './pages/other.js';

const { exportFile, shop, track, ...rest } = other;
const PAGES = { ...main, ...money, ...rest };
const PUBLIC = { shop, track };

const text = (body, status, headers = {}) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', ...headers } });

async function same(a, b) {
  const hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

/** حماية بكلمة سر (Basic Auth). أي اسم مستخدم + APP_PASSWORD */
async function guard(request, env) {
  if (!env.APP_PASSWORD) {
    // بدون قاعدة ما في بيانات نحميها. مع قاعدة: لازم كلمة سر.
    if (!env.DB || env.ALLOW_OPEN === 'true') return null;
    return text('أضف السر APP_PASSWORD في إعدادات الـ Worker (Settings → Variables and Secrets) عشان يفتح النظام.', 503);
  }
  const [type, value] = (request.headers.get('authorization') || '').split(' ');
  if (type === 'Basic' && value) {
    try {
      const decoded = new TextDecoder().decode(Uint8Array.from(atob(value), (c) => c.charCodeAt(0)));
      if (await same(decoded.slice(decoded.indexOf(':') + 1), env.APP_PASSWORD)) return null;
    } catch { /* ترويسة غير صالحة */ }
  }
  return text('مطلوب كلمة السر', 401, { 'www-authenticate': 'Basic realm="Sudan Stores CRM", charset="UTF-8"' });
}

const respond = (body) => new Response(String(body), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/' && url.pathname !== '/index.php') return text('Not found', 404);
    const db = database(env.DB);
    let page = url.searchParams.get('page') || 'dashboard';
    try {
      if (Object.hasOwn(PUBLIC, page) && request.method === 'GET') return respond(publicPage(await PUBLIC[page]({ db, url })));

      const blocked = await guard(request, env);
      if (blocked) return blocked;

      let form = null;
      if (request.method === 'POST') {
        // ضد CSRF: الطلب لازم يكون من نفس الموقع
        if (request.headers.get('origin') !== url.origin) return text('طلب غير صالح', 403);
        if (!db.ready) return text('قاعدة البيانات لسه ما مربوطة، فالحفظ ما شغال.', 503);
        form = await request.formData();
      }
      const sid = 1;
      if (page === 'export') return await exportFile({ db, sid, url });
      if (!Object.hasOwn(PAGES, page)) page = 'dashboard';
      const store = await db.first('SELECT * FROM stores WHERE id=?', sid);
      const body = await PAGES[page]({ db, sid, url, form, store });
      return respond(appPage({ page, store, dbReady: db.ready, body }));
    } catch (err) {
      console.error(err);
      return text('حصل خطأ. لو قاعدة البيانات جديدة، اتأكد إنك شغّلت schema.sql', 500);
    }
  },
};
