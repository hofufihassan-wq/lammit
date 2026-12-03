<script setup>
import { computed, ref } from 'vue'
import {
  ChartNoAxesCombined, Check, ChevronLeft, CircleDot, CircleOff, Coffee, DatabaseBackup, Gift, LayoutGrid,
  List, Mic, Monitor, Moon, Palette, PartyPopper, Play, RotateCcw, Settings2, SlidersHorizontal, Star, Sun, Volume2, VolumeX
} from '@lucide/vue'
import audioSources from './assets/audio/effects/SOURCES.md?url&no-inline'
import { cleanWheelChance, distributeOdds, resultWheel } from './reward-wheel'
import { version } from '../package.json'
import { numericDelays } from './numeric'
import QuizOptions from './QuizOptions.vue'
import SettingSwitch from './SettingSwitch.vue'
import { preferences } from './model'
import { palette } from './appearance'

const props = defineProps({
  settings:{type:Object,required:true},
  audioStatus:{type:String,default:''},
  narrationAvailable:Boolean, femaleAvailable:Boolean,
  effectAvailability:Object
})
const emit = defineEmits(['preview','reset-audio'])
const sections = {
  appearance:{title:'المظهر',icon:Palette},
  quiz:{title:'الاختبار',icon:SlidersHorizontal},
  audio:{title:'الصوت',icon:Volume2},
  result:{title:'النتائج',icon:ChartNoAxesCombined},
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
  { key:'scoreSound', label:'مؤثرات النتيجة' }
]
const effectGroups = [
  { label:'أصوات التفاعل', items:[
    { id:'click', label:'ضغط زر' },
    { id:'transition', label:'انتقال' },
    { id:'finish', label:'انتهاء الاختبار' }
  ] },
  { label:'مؤثرات النتيجة', items:[
    { id:'applause', label:'تصفيق' },
    { id:'lightApplause', label:'تصفيق خفيف' },
    { id:'success', label:'نجاح' },
    { id:'surprise', label:'مفاجأة' },
  ] }
]
const resultsOptions = [
  { key:'explanations',label:'عرض شرح الإجابات' },
  { key:'charts',label:'عرض الرسوم البيانية' },
  { key:'duration',label:'عرض الوقت المستغرق' },
  { key:'review',label:'عرض مراجعة الإجابات' }
]
const layoutOptions = [
  { id:'list', title:'قائمة عمودية', icon:List },
  { id:'grid', title:'شبكة أعمدة', icon:LayoutGrid }
]
const rewards = [
  { id:'confetti', title:'قصاصات احتفالية', icon:PartyPopper },
  { id:'wheel', title:'عجلة المكافأة', icon:CircleDot },
  { id:'stars', title:'نجوم احتفالية', icon:Star },
  { id:'none', title:'بدون احتفال', icon:CircleOff }
]
const selectedSection = ref('appearance')
const content = ref(null)
const coffeePreview = computed(() => palette('coffee', props.settings))
const effectAvailable = id => props.effectAvailability?.[id] !== false
const wheelPrizes=computed(()=>resultWheel({},props.settings))
const prizeLabel=index=>['المكافأة الأولى','المكافأة الثانية'][index] || 'المكافأة '+(index+1)
function editPrize(index,name) {
  if (!wheelUnlocked.value) return
  props.settings.wheelPrizes=wheelPrizes.value.map((prize,i)=>i===index ? {...prize,name} : prize)
}
function addPrize() {
  if (!wheelUnlocked.value) return
  props.settings.wheelPrizes=[...wheelPrizes.value,{name:'',chance:0}]
}
function removePrize(index) {
  if (!wheelUnlocked.value || wheelPrizes.value.length<=2) return
  props.settings.wheelPrizes=distributeOdds(wheelPrizes.value.filter((_,i)=>i!==index))
}
const wheelUnlocked=ref(false)
const wheelPin=ref('')
const wheelPinError=ref('')
const checkingPin=ref(false)
async function unlockWheel() {
  if (checkingPin.value) return
  const pin=wheelPin.value.replace(/[٠-٩۰-۹]/g,digit=>String(digit.charCodeAt(0)&15))
  if (!/^\d{4,12}$/.test(pin)) { wheelPinError.value='أدخل رمزًا من ٤ إلى ١٢ رقمًا.'; return }
  checkingPin.value=true
  wheelPinError.value=''
  try {
    const stored=props.settings.wheelPin
    const salt=stored ? stored.split('.')[0] : [...crypto.getRandomValues(new Uint8Array(16))]
      .map(byte=>byte.toString(16).padStart(2,'0')).join('')
    const encoder=new TextEncoder()
    const key=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits'])
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:600000,hash:'SHA-256'},key,256)
    const verifier=salt+'.'+[...new Uint8Array(bits)].map(byte=>byte.toString(16).padStart(2,'0')).join('')
    if (stored && stored!==verifier) { wheelPinError.value='رمز الحماية غير صحيح.'; return }
    if (!stored) props.settings.wheelPin=verifier
    wheelUnlocked.value=true
  } catch {
    wheelPinError.value='تعذّر التحقق من رمز الحماية.'
  } finally {
    checkingPin.value=false
    wheelPin.value=''
  }
}
function setWheelChance(event,index) {
  if (!wheelUnlocked.value) return
  const chance=cleanWheelChance(event.target.valueAsNumber)
  const prizes=wheelPrizes.value
  const others=distributeOdds(prizes.filter((_,i)=>i!==index),100-chance)
  props.settings.wheelPrizes=prizes.map((prize,i)=>i===index ? {...prize,chance} : others[i<index ? i : i-1])
  event.target.value=chance
}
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
  heading.closest('section').scrollIntoView({ block:'start', behavior:props.settings.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
}
</script>

<template>
  <div class="settings-screen">
    <header class="settings-intro panel">
      <span class="settings-symbol"><Settings2 :size="25" aria-hidden="true"/></span>
      <div><h1>الإعدادات</h1><p class="muted">خصّص مظهر الموقع وطريقة حل الاختبارات وعرض نتائجها.</p></div>
    </header>

    <p class="muted" aria-label="إصدار المسابقات">الإصدار <bdi>{{version}}</bdi></p>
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
          <fieldset class="stack">
            <legend>إدخال الإجابات الرقمية</legend>
            <label>الانتقال التلقائي بعد كتابة العدد
              <select v-model="settings.numericAdvance">
                <option :value="null">حسب وضع الاختبار</option>
                <option :value="true">مفعّل</option><option :value="false">متوقف</option>
              </select>
            </label>
            <label>مهلة التوقف بعد الكتابة
              <select v-model.number="settings.numericDelay">
                <option v-for="delay in numericDelays" :key="delay" :value="delay">{{delay}} مللي ثانية</option>
              </select>
            </label>
            <label>لوحة الأرقام
              <select v-model="settings.numericKeyboard" aria-label="لوحة الأرقام"><option value="device">لوحة الجهاز</option><option value="site">لوحة الموقع</option></select>
            </label>
          </fieldset>
        </section>

        <section class="settings-panel panel" aria-labelledby="settings-heading-audio">
          <header class="settings-panel-header settings-audio-header">
            <span class="settings-section-symbol"><Volume2 :size="20" aria-hidden="true"/></span>
            <div><h2 id="settings-heading-audio" tabindex="-1">إعدادات الصوت</h2><p class="muted">اضبط الصوت البشري والمؤثرات كلًا على حدة.</p></div>
            <button class="text-button settings-reset-audio" type="button" @click="emit('reset-audio')"><RotateCcw :size="16" aria-hidden="true"/> استعادة إعدادات الصوت</button>
          </header>
          <SettingSwitch v-model="settings.sound" class="settings-audio-master" label="تشغيل الصوت"/>
          <p v-if="!settings.sound" class="settings-audio-note muted"><VolumeX :size="17" aria-hidden="true"/> شغّل الصوت لتسمع المعاينات والأصوات في الاختبار.</p>
          <a class="audio-source-link" :href="audioSources" target="_blank" rel="noopener noreferrer">مصادر الأصوات وتراخيصها</a>
          <p v-if="audioStatus" role="status" class="settings-audio-note muted">{{ audioStatus }}</p>
          <div class="settings-audio-group">
            <h3><Mic :size="17" aria-hidden="true"/> الصوت البشري</h3>
            <SettingSwitch v-model="settings.voiceEnabled" label="تشغيل الصوت البشري"/>
            <label v-if="femaleAvailable">صوت التعليق
              <select v-model="settings.voice"><option value="male">رجل</option><option value="female">امرأة</option></select>
            </label>
            <button type="button" class="align-start" :disabled="!settings.sound || !settings.voiceVolume || !narrationAvailable"
              @click="emit('preview',{kind:'voice'})">
              <Play :size="15" aria-hidden="true"/> {{settings.voice==='female' ? 'جرّب صوت المرأة' : 'جرّب صوت الرجل'}}
            </button>
            <label class="settings-range">
              <span>مستوى الصوت البشري <span class="settings-range-value" aria-hidden="true">{{ settings.voiceVolume }}٪</span></span>
              <input v-model.number="settings.voiceVolume" type="range" min="0" max="100"
                :aria-valuetext="settings.voiceVolume+'٪'" aria-label="مستوى الصوت البشري">
            </label>
          </div>
          <div class="settings-audio-group">
            <h3><Volume2 :size="17" aria-hidden="true"/> المؤثرات الصوتية</h3>
            <div class="settings-switch-grid">
              <SettingSwitch v-for="option in soundOptions" :key="option.key" v-model="settings[option.key]" :label="option.label"/>
            </div>
            <label class="settings-range">
              <span>مستوى المؤثرات الصوتية <span class="settings-range-value" aria-hidden="true">{{ settings.effectsVolume }}٪</span></span>
              <input v-model.number="settings.effectsVolume" type="range" min="0" max="100"
                :aria-valuetext="settings.effectsVolume+'٪'" aria-label="مستوى المؤثرات الصوتية">
            </label>
            <div v-for="group in effectGroups" :key="group.label" class="settings-samples">
              <h4>جرّب {{ group.label }}</h4>
              <div class="settings-sample-grid">
                <button v-for="effect in group.items" :key="effect.id" type="button"
                  :disabled="!settings.sound || !settings.effectsVolume || !effectAvailable(effect.id)"
                  :aria-label="'جرّب '+effect.label" :aria-description="effectAvailable(effect.id) ? undefined : 'غير متاح'"
                  @click="emit('preview',{kind:'effect',effect:effect.id})">
                  <Play :size="15" aria-hidden="true"/> {{ effect.label }}
                  <small v-if="!effectAvailable(effect.id)" class="muted" aria-hidden="true">غير متاح</small>
                </button>
              </div>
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
          <fieldset class="settings-reward">
            <legend><Gift :size="17" aria-hidden="true"/> مكافأة الدرجة الكاملة</legend>
            <p class="muted">اختر الاحتفال الذي يظهر عند إحراز ١٠٠٪.</p>
            <div class="settings-reward-options">
              <label v-for="reward in rewards" :key="reward.id" class="settings-reward-option">
                <input v-model="settings.reward" :value="reward.id" type="radio" name="perfect-score-reward">
                <component :is="reward.icon" :size="20" aria-hidden="true"/>
                <span>{{ reward.title }}</span>
              </label>
            </div>
            <template v-if="settings.reward==='wheel'">
              <form v-if="!wheelUnlocked" class="stack" @submit.prevent="unlockWheel">
                <label>رمز حماية نسب الحظ
                  <input v-model="wheelPin" type="password" inputmode="numeric" maxlength="12"
                    :autocomplete="settings.wheelPin ? 'current-password' : 'new-password'">
                </label>
                <button type="submit" class="align-start" :disabled="checkingPin">{{ settings.wheelPin ? 'فتح تعديل النسب' : 'إنشاء رمز الحماية' }}</button>
                <p v-if="wheelPinError" class="error" role="alert">{{ wheelPinError }}</p>
              </form>
              <button v-else type="button" class="align-start" @click="wheelUnlocked=false">قفل النسب</button>
              <div v-if="wheelUnlocked" class="settings-wheel-prizes">
                <div v-for="(prize,index) in wheelPrizes" :key="index" class="settings-wheel-prize">
                  <label class="settings-reward-text">
                    {{ prizeLabel(index) }}
                    <input :value="prize.name" type="text" maxlength="120" @input="editPrize(index,$event.target.value)">
                  </label>
                  <label v-if="wheelUnlocked" class="settings-reward-text">
                    نسبة الحظ
                    <span class="settings-wheel-chance">
                      <input :value="prize.chance" type="number"
                        min="0" max="100" step="1" inputmode="numeric" :aria-label="'نسبة حظ '+prizeLabel(index)" @change="setWheelChance($event,index)">
                      <span aria-hidden="true">٪</span>
                    </span>
                  </label>
                  <button v-if="wheelPrizes.length>2" type="button" :aria-label="'حذف '+prizeLabel(index)" @click="removePrize(index)">حذف</button>
                </div>
              </div>
              <button v-if="wheelUnlocked" type="button" class="align-start" @click="addPrize">إضافة مكافأة</button>
              <p v-if="wheelUnlocked" class="muted">مجموع النسب ١٠٠٪. المكافأة ذات حظ ٠٪ تستبعد من السحب.</p>
            </template>
            <label v-else-if="settings.reward!=='none'" class="settings-reward-text">
              المكافأة (اختياري)
              <input v-model="settings.rewardText" type="text" maxlength="120" placeholder="مثال: اختيار النشاط القادم">
            </label>
          </fieldset>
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
.settings-sections button[aria-current] {background:color-mix(in srgb,var(--accent) 15%,var(--field));color:var(--accent-text);border-color:var(--control-accent)}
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
.settings-color,.settings-range,.settings-audio-master,.settings-audio-group,.settings-review-layout,.settings-reward {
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
.settings-audio-header {flex-wrap:wrap}
.settings-reset-audio {margin-inline-start:auto}
.settings-audio-note {display:flex;align-items:center;gap:.5rem;font-size:.86rem}
.settings-audio-note svg {flex:none}
.settings-audio-group {display:grid;gap:.7rem;padding:.8rem}
.settings-audio-group h3 {display:flex;align-items:center;gap:.42rem;color:var(--accent-text);font-size:1rem}
.settings-audio-group .settings-range {background:var(--card)}
.settings-samples,.settings-review-layout {display:grid;gap:.55rem}
.settings-samples {padding-top:.55rem;border-top:1px solid var(--border)}
.settings-samples h4,.settings-review-layout h3 {font-size:.91rem;margin:0}
.settings-sample-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}
.settings-sample-grid button {gap:.32rem;padding-inline:.4rem;background:var(--card);flex-wrap:wrap}
.settings-sample-grid small {flex-basis:100%;font-size:.74rem}
.settings-layout-options button {padding-inline:.4rem}
.settings-reward {display:grid;gap:.65rem;margin:0}
.settings-reward legend {display:flex;align-items:center;gap:.4rem;color:var(--accent-text);font-size:.94rem;font-weight:800}
.settings-reward p {font-size:.88rem}
.settings-reward-options {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.45rem}
.settings-reward-option {
  position:relative;display:grid;justify-items:center;align-content:center;gap:.32rem;min-height:4.3rem;padding:.45rem .3rem;
  border:1px solid var(--border);border-radius:10px;background:var(--card);cursor:pointer;text-align:center;font-size:.82rem;
}
.settings-reward-option input {position:absolute;inset-block-start:.4rem;inset-inline-start:.4rem;width:.85rem;height:.85rem;margin:0}
.settings-reward-option svg {color:var(--muted)}
.settings-reward-option:hover,.settings-reward-option:has(input:checked) {border-color:var(--control-accent)}
.settings-reward-option:has(input:checked) {background:color-mix(in srgb,var(--accent) 12%,var(--card));color:var(--accent-text)}
.settings-reward-option:has(input:checked) svg {color:inherit}
.settings-reward-option:has(input:focus-visible) {outline:2px solid var(--control-accent);outline-offset:3px}
.settings-reward-text {font-size:.89rem}
.settings-reward-text input {background:var(--card)}
.settings-wheel-prizes {display:grid;gap:.55rem}
.settings-wheel-prize {display:grid;grid-template-columns:minmax(0,1fr);gap:.65rem;align-items:end}
.settings-wheel-prize:has(.settings-wheel-chance) {grid-template-columns:minmax(0,1fr) minmax(5rem,8rem) auto}
.settings-wheel-chance {position:relative;display:grid;align-items:center}
.settings-wheel-chance input {padding-inline-end:1.65rem;font-variant-numeric:tabular-nums}
.settings-wheel-chance > span {position:absolute;inset-inline-end:.55rem;color:var(--muted);pointer-events:none}
@media(max-width:850px) {
  .settings-layout {grid-template-columns:minmax(0,1fr);gap:.75rem}
  .settings-sections {position:static;grid-template-columns:repeat(5,minmax(0,1fr))}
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
  .settings-sample-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
  .settings-reward-options {grid-template-columns:repeat(2,minmax(0,1fr))}

  .settings-reset-audio {margin-inline-start:0}
}
.audio-source-link {color:var(--accent-text);font-size:.88rem;justify-self:start}
</style>
