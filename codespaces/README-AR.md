# تشغيل Stream Chaos V9 من الهاتف
1. افتح https://github.com/codespaces/new?repo=1481030829 واختر main وبيئة Stream Chaos V9 وأصغر جهاز (2 cores).
2. بعد إنشاء Codespace ينفذ postCreateCommand تجهيز EGL وFFmpeg وPython وOpenCode واختبارات المشروع. إذا فشل، راجع سجل الإنشاء ثم نفذ bash codespaces/setup.sh من جذر المستودع.
3. يبدأ OpenCode تلقائياً عند تشغيل البيئة (postStartCommand). للتشغيل اليدوي أو تشخيص المشكلة نفذ bash codespaces/start.sh. افتح الرابط المطبوع أو منفذ 4096 من تبويب Ports. أبقِ المنفذ Private؛ لا تنشر كلمة المرور.
4. سجّل الدخول إلى واجهة OpenCode عند الحاجة باسم opencode وكلمة المرور المحفوظة في ملف خاص خارج المستودع؛ لعرضها في Terminal نفذ: `cat "${XDG_STATE_HOME:-$HOME/.local/state}/streamchaos-opencode/password"`. اختر نموذجاً مجانياً متاحاً صراحةً في واجهة اختيار النماذج؛ لا تضف مفتاحاً أو بطاقة لخدمة مدفوعة. إن لم يتوفر نموذج مجاني توقف.
5. أرسل: @blocky-shorts اقرأ AGENTS.md وcloud/README.md. تأكد من الرندر الفعلي، ثم ابدأ أسئلة الفيديو بالعربية واحداً واحداً. حافظ على جودة 4K وBob.
6. ملفات الحلقات في projects/. نزّل MP4 والمعاينات من مستكشف ملفات Codespaces. لا ترفع الصوت أو الفيديو أو المفاتيح إلى GitHub.
7. عند الانتهاء أوقف Codespace من https://github.com/codespaces. لا تحذف البيئة قبل تنزيل النتائج.
## اختبار قبل الحلقة
من جذر المستودع: bash cloud/setup.sh
أنشئ مشروعاً تجريبياً منفصلاً: cp -r .agents/skills/blocky-shorts/examples/codex-quality projects/codespaces-benchmark
ثم bash cloud/render.sh check projects/codespaces-benchmark
ثم bash cloud/render.sh preview projects/codespaces-benchmark
افحص المعاينة بصرياً قبل رندر 4K. لا تفترض توفر GPU. استخدم دفعات frames كما في cloud/README.md.
## التكلفة
حصة GitHub Free الشخصية المعتادة 120 ساعة نواة و15 GB-month، أي 60 ساعة تقريباً على جهاز ثنائي النواة قبل استهلاك التخزين. تحقق من ميزانيتك وضع حد إنفاق صفر لخدمة Codespaces قبل الإنشاء إذا أردت تجنب أي تكلفة. النموذج المجاني وحدوده منفصلة عن حصة Codespaces. المستودع عام حالياً؛ يفضل جعله خاصاً.

## استئناف OpenCode
السيرفر منفصل عن Terminal، ولا يتوقف بسبب إغلاقها وحده. عند توقف Codespace بسبب الخمول تتوقف كل عملياته؛ افتح نفس البيئة من https://github.com/codespaces لاستئنافها. لا تستخدم keep-alive لتجاوز مهلة الخمول. للبيئات القديمة، احفظ تغييراتك أولاً ثم نفذ `git pull --ff-only` و`bash codespaces/start.sh` بعد إيقاف السيرفر الأمامي القديم. لتطبيق postStartCommand على البيئة القديمة قد يلزم Rebuild Container؛ نزّل نتائجك واحفظ بيانات OpenCode المهمة قبل إعادة البناء. لا تحذف البيئة.
