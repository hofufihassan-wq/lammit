# توليد أصوات النتائج العربية

يولّد البرنامج 12 مقطع MP3 قبل بناء الموقع باستخدام Google Cloud Text-to-Speech وأصوات Chirp 3 HD العربية. يستخدم صوت Charon للرجال وصوت Aoede للنساء، ويتحقق من ظهورهما في دليل الأصوات قبل طلب المقاطع.

شغّل الأمر من بيئة تسمح بالوصول إلى `texttospeech.googleapis.com` ويعمل فيها Google Cloud CLI. استخدم مشروع Google Cloud مخوّلًا لك، مفعّلة فيه واجهة Text-to-Speech والفوترة، ولهوية تملك إذن استهلاك الواجهة. قد تحتسب Google استخدام الصوت على المشروع المحدد.

```sh
gcloud auth application-default login
node --use-env-proxy tools/generate-google-voices.mjs --project YOUR_GOOGLE_CLOUD_PROJECT_ID
npm run build
```

يمكن استخدام هوية ADC الموجودة في بيئة التنفيذ مكان تسجيل الدخول التفاعلي. يكتب البرنامج الملفات تحت `src/assets/audio/voices/male/` و`src/assets/audio/voices/female/`. استخدم نسخة عمل خالية من مجلد `voices` أثناء التوليد لحماية المقاطع الموجودة. تبقى بيانات اعتماد Google في بيئة التوليد وتُقدّم المقاطع الناتجة من ملفات الموقع.

- [إعداد اعتماد ADC](https://cloud.google.com/docs/authentication/provide-credentials-adc)
- [أصوات Chirp 3 HD](https://cloud.google.com/text-to-speech/docs/chirp3-hd)
- [إعداد Cloud Text-to-Speech](https://cloud.google.com/text-to-speech/docs/before-you-begin)
- [مرجع واجهة توليد الصوت](https://cloud.google.com/text-to-speech/docs/reference/rest/v1/text/synthesize)
