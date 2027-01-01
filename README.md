# Sudan Stores CRM

نظام ويب بواجهة عربية لإدارة المتاجر السودانية. بيشتغل على Cloudflare Workers، وقاعدة البيانات Cloudflare D1.

## التشغيل على جهازك
يحتاج Node.js 22 أو أحدث.

```
npm install
npm run build
npm run dev
```
افتح http://localhost:8787 — القاعدة محلية على جهازك، والحفظ شغال.

## النشر من GitHub
Cloudflare → Workers & Pages → Create → Import a repository

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

بدون قاعدة بيانات: الموقع بيفتح والصفحات فاضية، والحفظ ما شغال.

## تشغيل قاعدة البيانات (لمن تكون جاهز)
1. **أولاً** ضيف سر باسم `APP_PASSWORD`: إعدادات الـ Worker → Variables and Secrets.
2. أنشئ قاعدة: Storage & Databases → D1 → Create، باسم `sudan-stores-crm`.
3. في Console بتاع القاعدة، الصق محتوى `schema.sql` ونفّذه.
4. في `wrangler.jsonc` شيل التعليق من `d1_databases` وحط الـ Database ID، وارفع التعديل.

الدخول: أي اسم مستخدم + كلمة السر. صفحتا `?page=shop&store=1` و `?page=track` عامتين للزبائن.

## الفرق عن نسخة PHP
- رفع الصور ما متاح (يحتاج Cloudflare R2).
- ما في حسابات موظفين ولا صفحة أدمن: متجر واحد بكلمة سر واحدة.
- البيانات القديمة (SQLite) ما بتنتقل تلقائياً.
