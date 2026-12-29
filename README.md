# لوحة التميّز البحثي · جامعة نجران

https://aaetran-ship-it.github.io/najran-university-research/

أبحاث منسوبي جامعة نجران في المجلات المصنفة منذ 2007، حسب الكلية والقسم والباحث. المنهجية وحدود البيانات في صفحة «المنهجية» داخل اللوحة.

- `index.html` و`style.css` و`app.js` و`data/`: الموقع.
- `pipeline/scripts/fetch_openalex.py` ثم `fetch_patents.py` ثم `build_site.py`: جمع البيانات وبناؤها (Python دون مكتبات إضافية). تعمل تلقائيًا كل شهر من تبويب Actions.
- `pipeline/scripts/units.py`: الكليات والأقسام وقواعد قراءة الانتماء. `theme.py`: الألوان والنقوش.
- `pipeline/data/quartiles.json`: أرباع SCImago 2025. تُحدَّث سنويًا.
