# مصادر المؤثرات الصوتية في المسابقات

## تصفيق الجمهور

**«10 Second Applause»**، تسجيل جمهور لـ **Mike Koenig** منشور على SoundBible بترخيص [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). استُخدم الملف `sfx/gp_end.ogg` الموزّع مع أصول SuperTuxKart. يحتوي `sfx/License.txt` في المرجع على اسم المؤلف والترخيص.

- `applause.mp3` مقتطف من الجزء الأول من التسجيل.
- `light-applause.mp3` مقتطف من الجزء الأخير مع خفض مستوى الصوت.
- التعديلات تقتصر على القص وتعديل المستوى والتلاشي والترميز إلى MP3.

[المصدر الأصلي](https://soundbible.com/989-10-Second-Applause.html) · [ملف المصدر](https://github.com/minghuadev/stk-assets/blob/801d9d8c9812df036f1022a8dcb622026a82d3f8/sfx/gp_end.ogg) · [ترخيص الأصول](https://github.com/minghuadev/stk-assets/blob/801d9d8c9812df036f1022a8dcb622026a82d3f8/sfx/License.txt)

## بقية المؤثرات

**Oculus Audio Pack 01** by **Oculus VR, LLC**, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). ملفات OGG المنشورة في مستودع Meta Open Sound مشتقة من ملفات WAV الأصلية. في المسابقات قُصّت المقاطع وضُبط مستواها وحُوّلت إلى MP3؛ التعديلات الزمنية لا تغيّر مصدرها.

| ملف التطبيق | تسجيل المصدر |
| --- | --- |
| `button.mp3` | `UIClick_WoodBack_OS_01.ogg` |
| `transition.mp3` | `WHSH_WhooshSmall_OS_01.ogg` |
| `finish.mp3` | `UIClick_CasualMusicalConfirm_OS_01.ogg` |
| `success.mp3` | `MUSCStngr_VictoryPiano_OS_01.ogg` |
| `surprise.mp3` | `MUSCStngr_LevelUpMallet_OS_01.ogg` |
| `calm.mp3` | `MUSCChim_WindChimes_LOOP_01.ogg` |
| `encouragement.mp3` | `MUSCStngr_VictoryMallet_OS_01.ogg` |

[صفحة المجموعة الأصلية](https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/) · [نسخة Meta Open Sound المستخدمة](https://github.com/facebookincubator/Meta-open-sound/tree/514c926efecdb3c7812bf00eedf8e5c8d61dd681/corpora/oculus-audio-pack) · [إشعار النسب](https://github.com/facebookincubator/Meta-open-sound/blob/514c926efecdb3c7812bf00eedf8e5c8d61dd681/corpora/oculus-audio-pack/ATTRIBUTION.md)

## التعليق العربي المرفق

وُلّدت عبارات النتائج الست محليًا باستخدام **Supertonic 3** من **Supertone** مع **sherpa-onnx 2.0.3**. استُخدم المتحدث **M2** للصوت الرجالي والمتحدثة **F2** للصوت النسائي. ضُبطت علامات الوقف وتشكيل بعض الكلمات، ثم وُحّد مستوى الصوت وحُفظت العبارات بصيغة MP3. يحمّل الموقع المقاطع الجاهزة من مجلد `voices/`.

تُرخص أوزان Supertonic 3 وفق **OpenRAIL-M**، وتُرخص أمثلة الشفرة وفق **MIT**. [المشروع والمصدر](https://github.com/supertone-oss-archive/supertonic) · [ترخيص النموذج](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE) · [الأوزان المستخدمة](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2)

## التعليق العربي السابق

وُلّدت مقاطع نتائج المسابقات مسبقًا بواسطة **sherpa-onnx 1.12.28** من نموذجَي **OpenVoiceOS** ‏`phoonnx_ar-SA_miro_espeak_V2` (صوت رجولي) و`phoonnx_ar-SA_dii_espeak` (صوت نسائي)، باستخدام الأوزان المنشورة مع Sherpa-ONNX. عُدّل تشكيل النص وعلامات الوقف، وثُبّت مستوى المقاطع ثم رُمّزت إلى MP3. يُشغّل الموقع الملفات محليًا.

تخضع مقاطع التعليق المحفوظة في `legacy/openvoiceos/` لترخيص CC BY-NC-SA 4.0، وفق ترخيص النموذجين. [نص الترخيص](https://creativecommons.org/licenses/by-nc-sa/4.0/)

[نموذج Miro V2 ومصدره](https://huggingface.co/OpenVoiceOS/phoonnx_ar-SA_miro_espeak_V2) · [نموذج Dii ومصدره](https://huggingface.co/OpenVoiceOS/phoonnx_ar-SA_dii_espeak) · [أوزان Sherpa-ONNX](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) · [توضيح الترخيص من المؤلف](https://github.com/k2-fsa/sherpa-onnx/pull/2480)
