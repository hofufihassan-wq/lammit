<script setup>
import { computed, ref } from 'vue'
import {
  ChartNoAxesCombined, Check, ChevronLeft, Cloud, Coffee, DatabaseBackup, LayoutGrid,
  List, Monitor, Moon, Palette, Play, Settings2, SlidersHorizontal, Sun, Volume2
} from '@lucide/vue'
import QuizOptions from './QuizOptions.vue'
import SettingSwitch from './SettingSwitch.vue'
import { preferences } from './model'
import { palette } from './appearance'

const props = defineProps({ settings:{type:Object,required:true} })
const emit = defineEmits(['preview'])
const sections = {
  appearance:{title:'المظهر',icon:Palette},
  quiz:{title:'الاختبار',icon:SlidersHorizontal},
  audio:{title:'الصوت',icon:Volume2},
  result:{title:'النتائج',icon:ChartNoAxesCombined},
  sync:{title:'المزامنة',icon:Cloud},
  backup:{title:'النسخ الاحتياطي',icon:DatabaseBackup}
}
const themes = [
  {id:'dark',title:'داكن',icon:Moon},
  {id:'light',title:'فاتح',icon:Sun},
  {id:'coffee',title:'بني',icon:Coffee},
  {id:'system',title:'حسب النظام',icon:Monitor}
]
const soundOptions = [
  { key:'click', label:'صوت الأزرار' },
  { key:'transition', label:'صوت الانتقال' },
  { key:'finish', label:'صوت انتهاء الاختبار' },
  { key:'scoreSound', label:'ردّ فعل عند النتيجة' }
]
const samples = [
  { score:100, reaction:'تصفيق' },
  { score:50, reaction:'همّ' },
  { score:0, reaction:'أوه' }
]
const resultsOptions = [
  { key:'explanations',label:'عرض شرح الإجابات' },
  { key:'charts',label:'عرض الرسوم البيانية' },
  { key:'duration',label:'عرض الوقت المستغرق' },
  { key:'celebrate',label:'الاحتفال بالدرجة الكاملة' },
  { key:'review',label:'عرض مراجعة الإجابات' }
]
const layoutOptions = [
  { id:'list', title:'قائمة عمودية', icon:List },
  { id:'grid', title:'شبكة أعمدة', icon:LayoutGrid }
]
const selectedSection = ref('appearance')
const content = ref(null)
const coffeePreview = computed(() => palette('coffee', props.settings))
function themePreview(id) {
  if (id==='dark') return { '--swatch-accent':props.settings.darkAccent }
  if (id==='light') return { '--swatch-accent':props.settings.lightAccent }
  if (id==='coffee') return { '--swatch-bg':coffeePreview.value['--bg'], '--swatch-accent':coffeePreview.value['--accent'] }
  return {}
}
const clickSection = key => {
  selectedSection.value = key
  const heading = content.value.querySelector('#settings-heading-' + key)
  heading.focus({ preventScroll:true })
  heading.closest('section').scrollIntoView({ block:'start', behavior:props.settings.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' })
}
</script>

<template>
  <div class="settings-screen">
    <header class="settings-intro panel">
      <span class="settings-symbol"><Settings2 :size="25" aria-hidden="true"/></span>
      <div><h1>الإعدادات</h1><p class="muted">خصّص مظهر الموقع وطريقة حل الاختبارات وعرض نتائجها.</p></div>
    </header>

    <div class="settings-layout">
      <nav class="settings-sections panel" aria-label="أقسام الإعدادات">
        <button v-for="(section,key) in sections" :key="key" type="button" :aria-current="selectedSection===key ? 'location' : undefined"
          @click="clickSection(key)">
          <component :is="section.icon" :size="18" aria-hidden="true"/>
          <span>{{ section.title }}</span>
          <ChevronLeft class="settings-section-arrow" :size="15" aria-hidden="true"/>
        </button>
      </nav>

      <div ref="content" class="settings-content">
        <section class="settings-panel panel" aria-labelledby="settings-heading-appearance">
          <header class="settings-panel-header">
            <span class="settings-section-symbol"><Palette :size="20" aria-hidden="true"/></span>
            <div><h2 id="settings-heading-appearance" tabindex="-1">المظهر</h2><p class="muted">اختر الثيم والألوان وحجم الخط.</p></div>
          </header>
          <div class="settings-theme-grid" aria-label="الثيم">
            <button v-for="theme in themes" :key="theme.id" type="button" class="settings-theme-tile"
              :class="{ selected:settings.theme===theme.id }" :aria-label="theme.title" :aria-pressed="settings.theme===theme.id"
              :data-swatch="theme.id" :style="themePreview(theme.id)"
              @click="settings.theme=theme.id">
              <span class="settings-theme-visual" aria-hidden="true">
                <component :is="theme.icon" :size="22"/>
                <span class="settings-theme-mini"><i></i><i></i></span>
              </span>
              <span class="settings-theme-name">{{ theme.title }} <Check v-if="settings.theme===theme.id" :size="15" aria-hidden="true"/></span>
            </button>
          </div>
          <div class="settings-color-grid">
            <div v-for="color in [{key:'darkAccent',title:'لون الثيم الداكن'},{key:'lightAccent',title:'لون الثيم الفاتح'}]" :key="color.key"
              class="settings-color">
              <label><input v-model="settings[color.key]" type="color" :aria-label="color.title"><span>{{ color.title }}</span></label>
              <button type="button" class="text-button" :aria-label="'استعادة ' + color.title"
                :disabled="settings[color.key]===preferences[color.key]" @click="settings[color.key]=preferences[color.key]">استعادة</button>
            </div>
          </div>
          <div class="settings-range-grid">
            <label class="settings-range">
              <span>درجة اللون البني <span class="settings-range-value" aria-hidden="true">{{ settings.coffeeShade }}٪</span></span>
              <input v-model.number="settings.coffeeShade" type="range" min="0" max="100" :aria-valuetext="settings.coffeeShade+'٪'"
                aria-label="درجة اللون البني">
            </label>
            <label class="settings-range">
              <span>حجم الخط <span class="settings-range-value" aria-hidden="true">{{ settings.font }}٪</span></span>
              <input v-model.number="settings.font" type="range" min="90" max="125" step="5" :aria-valuetext="settings.font+'٪'" aria-label="حجم الخط">
            </label>
          </div>
          <SettingSwitch v-model="settings.motion" label="تشغيل الحركات"/>
        </section>

        <section class="settings-panel panel" aria-labelledby="settings-heading-quiz">
          <header class="settings-panel-header">
            <span class="settings-section-symbol"><SlidersHorizontal :size="20" aria-hidden="true"/></span>
            <div><h2 id="settings-heading-quiz" tabindex="-1">إعدادات الاختبار الافتراضية</h2><p class="muted">تُطبّق هذه الخيارات عند بدء اختبار جديد.</p></div>
          </header>
          <QuizOptions :options="settings"/>
        </section>

        <section class="settings-panel panel" aria-labelledby="settings-heading-audio">
          <header class="settings-panel-header">
            <span class="settings-section-symbol"><Volume2 :size="20" aria-hidden="true"/></span>
            <div><h2 id="settings-heading-audio" tabindex="-1">إعدادات الصوت</h2><p class="muted">اضبط أصوات التفاعل وردّ الفعل بعد التسليم.</p></div>
          </header>
          <SettingSwitch v-model="settings.sound" class="settings-audio-master" label="تشغيل الصوت"/>
          <div class="settings-switch-grid">
            <SettingSwitch v-for="option in soundOptions" :key="option.key" v-model="settings[option.key]"
              :label="option.label" :disabled="!settings.sound"/>
          </div>
          <label class="settings-range settings-volume">
            <span>مستوى الصوت <span class="settings-range-value" aria-hidden="true">{{ settings.volume }}٪</span></span>
            <input v-model.number="settings.volume" type="range" min="0" max="100" :aria-valuetext="settings.volume+'٪'" aria-label="مستوى الصوت">
          </label>
          <div class="settings-samples">
            <h3>جرّب أصوات النتيجة</h3>
            <div class="settings-sample-grid">
              <button v-for="sample in samples" :key="sample.score" type="button" :disabled="!settings.volume"
                :aria-label="'جرّب صوت '+sample.score+'٪ — '+sample.reaction" @click="emit('preview',sample.score)">
                <Play :size="15" aria-hidden="true"/><span>{{ sample.score }}٪</span><small>{{ sample.reaction }}</small>
              </button>
            </div>
          </div>
        </section>

        <section class="settings-panel panel" aria-labelledby="settings-heading-result">
          <header class="settings-panel-header">
            <span class="settings-section-symbol"><ChartNoAxesCombined :size="20" aria-hidden="true"/></span>
            <div><h2 id="settings-heading-result" tabindex="-1">صفحة النتيجة</h2><p class="muted">اختر ما يظهر بعد التسليم وطريقة عرض الأسئلة.</p></div>
          </header>
          <div class="settings-switch-grid">
            <SettingSwitch v-for="option in resultsOptions" :key="option.key" v-model="settings[option.key]" :label="option.label"/>
          </div>
          <div class="settings-review-layout">
            <h3>طريقة عرض المراجعة</h3>
            <div class="settings-layout-options">
              <button v-for="layout in layoutOptions" :key="layout.id" type="button"
                :aria-pressed="settings.reviewLayout===layout.id" :class="{ selected:settings.reviewLayout===layout.id }"
                @click="settings.reviewLayout=layout.id">
                <component :is="layout.icon" :size="18" aria-hidden="true"/> {{ layout.title }}
              </button>
            </div>
          </div>
        </section>

        <section class="settings-panel panel" aria-labelledby="settings-heading-sync">
          <header class="settings-panel-header">
            <span class="settings-section-symbol"><Cloud :size="20" aria-hidden="true"/></span>
            <h2 id="settings-heading-sync" tabindex="-1">المزامنة</h2>
          </header>
          <slot name="sync"/>
        </section>

        <section class="settings-panel panel" aria-labelledby="settings-heading-backup">
          <header class="settings-panel-header">
            <span class="settings-section-symbol"><DatabaseBackup :size="20" aria-hidden="true"/></span>
            <h2 id="settings-heading-backup" tabindex="-1">النسخ الاحتياطي</h2>
          </header>
          <slot name="backup"/>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-screen {display:grid;gap:1.2rem}
.settings-intro {
  display:flex;align-items:center;gap:1rem;padding:clamp(1rem,3vw,1.65rem);
  background:radial-gradient(ellipse at 8% 14%,color-mix(in srgb,var(--accent) 16%,transparent),transparent 62%),var(--card);
}
.settings-intro h1 {font-size:clamp(1.8rem,4vw,2.55rem)}
.settings-intro p {margin-top:.25rem}
.settings-symbol,.settings-section-symbol {
  display:grid;place-items:center;flex:none;color:var(--accent-text);
  background:color-mix(in srgb,var(--accent) 15%,var(--card));border:1px solid color-mix(in srgb,var(--accent) 22%,var(--border));
}
.settings-symbol {width:3.5rem;height:3.5rem;border-radius:15px}
.settings-section-symbol {width:2.65rem;height:2.65rem;border-radius:11px}
.settings-layout {display:grid;grid-template-columns:minmax(9.5rem,12rem) minmax(0,1fr);gap:1rem;align-items:start}
.settings-sections {position:sticky;top:1rem;display:grid;gap:.28rem;padding:.45rem}
.settings-sections button {display:grid;grid-template-columns:auto 1fr auto;gap:.45rem;text-align:start;padding-inline:.65rem;min-width:0}
.settings-sections button[aria-current] {background:color-mix(in srgb,var(--accent) 15%,var(--field));color:var(--accent-text);border-color:color-mix(in srgb,var(--accent) 33%,var(--border))}
.settings-section-arrow {opacity:.62}
.settings-content {display:grid;gap:1rem;min-width:0}
.settings-panel {display:grid;gap:.88rem;scroll-margin-top:1rem}
.settings-panel-header {display:flex;align-items:center;gap:.65rem;padding-block-end:.72rem;border-bottom:1px solid var(--border)}
.settings-panel-header h2 {font-size:1.22rem}
.settings-panel-header p {font-size:.86rem;margin-top:.08rem}
.settings-theme-grid {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem}
.settings-theme-tile {display:grid;gap:.55rem;grid-template-columns:minmax(0,1fr);align-content:start;padding:.4rem;text-align:start}
.settings-theme-visual {
  display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.5rem;min-height:2.85rem;padding:.45rem .52rem;
  background:var(--swatch-bg);color:var(--swatch-ink);border-radius:7px;border:1px solid color-mix(in srgb,var(--swatch-ink) 18%,transparent);
}
.settings-theme-tile[data-swatch=dark] {--swatch-bg:#191b25;--swatch-ink:#eeeaff;--swatch-accent:#a796ff}
.settings-theme-tile[data-swatch=light] {--swatch-bg:#eef1fa;--swatch-ink:#333750;--swatch-accent:#6366f1}
.settings-theme-tile[data-swatch=coffee] {--swatch-bg:#f3e8db;--swatch-ink:#573527;--swatch-accent:#996a50}
.settings-theme-tile[data-swatch=system] {--swatch-bg:#e8dff7;--swatch-ink:#4b3d61;--swatch-accent:#775991}
.settings-theme-mini {
  display:grid;gap:.22rem;justify-self:end;width:min(100%,2.8rem);padding:.33rem;
  border:1px solid color-mix(in srgb,var(--swatch-ink) 18%,transparent);border-radius:4px;
}
.settings-theme-mini i {display:block;height:3px;background:var(--swatch-accent);border-radius:1px}
.settings-theme-mini i:last-child {width:58%;opacity:.52}
.settings-theme-name {display:flex;align-items:center;justify-content:space-between;gap:.2rem;padding-inline:.14rem;font-size:.87rem;min-height:1.18rem}
.settings-color-grid,.settings-range-grid,.settings-switch-grid,.settings-layout-options {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}
.settings-color,.settings-range,.settings-audio-master,.settings-samples,.settings-review-layout {
  padding:.65rem .75rem;background:var(--field);border:1px solid var(--border);border-radius:12px;min-width:0;
}
.settings-color {display:flex;align-items:center;justify-content:space-between;gap:.38rem;min-height:3.6rem}
.settings-color label {display:flex;align-items:center;font-size:.9rem;cursor:pointer}
.settings-color input[type=color] {flex:none;width:2rem;height:2rem;padding:.14rem;cursor:pointer}
.settings-color .text-button {font-size:.78rem}
.settings-range {gap:.45rem}
.settings-range > span {display:flex;justify-content:space-between;align-items:baseline;gap:.4rem;font-size:.9rem}
.settings-range-value {color:var(--accent-text);font-variant-numeric:tabular-nums}
.settings-range input[type=range] {max-width:none;padding:0;margin:0;height:1.4rem;background:transparent;border:0}
.settings-volume {max-width:28rem}
.settings-samples,.settings-review-layout {display:grid;gap:.55rem}
.settings-samples h3,.settings-review-layout h3 {font-size:.94rem}
.settings-sample-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}
.settings-sample-grid button {gap:.32rem;padding-inline:.4rem}
.settings-sample-grid small {color:var(--muted);font-size:.77rem}
.settings-layout-options button {padding-inline:.4rem}
@media(max-width:850px) {
  .settings-layout {grid-template-columns:minmax(0,1fr);gap:.75rem}
  .settings-sections {position:static;grid-template-columns:repeat(6,minmax(0,1fr))}
  .settings-sections button {display:flex;justify-content:center;padding-inline:.3rem;font-size:.85rem}
  .settings-section-arrow {display:none}
}
@media(max-width:540px) {
  .settings-symbol {width:2.8rem;height:2.8rem}
  .settings-sections {grid-template-columns:repeat(3,minmax(0,1fr))}
  .settings-sections button {gap:.24rem;font-size:.77rem}
  .settings-sections button svg {width:.9rem}
  .settings-panel {padding:.8rem}
  .settings-theme-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
  .settings-color-grid,.settings-range-grid,.settings-switch-grid {grid-template-columns:1fr}
  .settings-sample-grid button {flex-wrap:wrap}
}
</style>
