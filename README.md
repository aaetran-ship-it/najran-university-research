# لوحة التميّز البحثي · جامعة نجران

https://aaetran-ship-it.github.io/najran-university-research/

أبحاث منسوبي جامعة نجران في المجلات المصنفة منذ 2007، حسب الكلية والقسم والباحث. المنهجية وحدود البيانات في صفحة «المنهجية» داخل اللوحة.

- `index.html` و`style.css` و`app.js` و`data/`: الموقع.
- `pipeline/scripts/fetch_openalex.py` ثم `fetch_patents.py` ثم `build_site.py` (و`fetch_orcid.py` للتحكيم والروابط): جمع البيانات وبناؤها (Python دون مكتبات إضافية). تعمل تلقائيًا يومي 1 و15 من كل شهر، ويمكن تشغيلها يدويًا من تبويب Actions. إذا فشل الجمع أو نقصت السجلات بوضوح تبقى البيانات المنشورة كما هي.
- `pipeline/scripts/units.py`: الكليات والأقسام وقواعد قراءة الانتماء. `theme.py`: الألوان والنقوش.
- `pipeline/data/quartiles.json`: أفضل ربع سنوي لكل مجلة في SCImago من 2006 إلى 2025 (حرف لكل سنة)، من حزمة sjrdata. تُحدَّث سنويًا.
