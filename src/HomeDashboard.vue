<script setup>
import { computed, ref } from 'vue'
import { ArrowLeft, BookOpen, ChartNoAxesCombined, ClipboardCheck, FileQuestion, History, Play, Plus, Users } from '@lucide/vue'
import LibraryIcon from './LibraryIcon.vue'
import quizArtwork from './assets/hero.webp'
import { arabicNumber } from './library-folders'
import { sectionPerformance } from './performance'
import { answered, date, summary } from './model'

const props = defineProps({
  libraries:{type:Array,required:true},
  results:{type:Array,required:true},
  participants:{type:Array,required:true},
  active:Object
})
const emit = defineEmits(['start','libraries','resume','open-library','result','history','create-library','practice','custom','people','levels'])
const person=ref('')
const visibleResults=computed(()=>props.results.filter(run=>!person.value || run.participantId===person.value))
const weaknesses=computed(()=>sectionPerformance(visibleResults.value,props.libraries).filter(group=>group.percent<100).slice(0,3))
const metrics = computed(() => [
  {label:'المكتبات',count:props.libraries.length,icon:BookOpen,tone:'var(--accent-text)'},
  {label:'الأسئلة',count:props.libraries.reduce((sum,library)=>sum+library.questions.length,0),icon:FileQuestion,tone:'var(--accent-text)'},
  {label:'الاختبارات المسلّمة',count:props.results.length,icon:ClipboardCheck,tone:'var(--good)'},
  {label:'المتسابقون المحفوظون',count:props.participants.length,icon:Users,tone:'var(--warn)'}
])
const resultsByDate = computed(() => [...visibleResults.value].sort((left,right)=>right.ended-left.ended)
  .map(result=>({result,score:summary(result)})))
const scored = computed(() => resultsByDate.value.filter(({score})=>!score.pending))
const scoreTrend = computed(() => scored.value.slice(0,8).reverse())
const average = computed(() => scored.value.length
  ? Math.round(scored.value.reduce((total,{score})=>total+score.percent,0)/scored.value.length)
  : null)
const recent = computed(() => resultsByDate.value.slice(0,4))
const latestLibraries = computed(() => [...props.libraries].sort((left,right)=>right.updated-left.updated).slice(0,4))
const activeAnswered = computed(() => props.active?.questions.filter(q=>answered(props.active.answers[q.id],q)).length || 0)
const percent = number => arabicNumber.format(number)+'٪'
</script>

<template>
  <div class="dashboard">
    <section class="dashboard-welcome">
      <div class="dashboard-welcome-copy">
        <h1>اختبر معلوماتك،<br> <span>وطوّر مستواك.</span></h1>
        <p>ابدأ اختبارًا من مكتباتك وراجع نتائجك في مكان واحد.</p>
        <div class="row wrap">
          <button class="primary" @click="emit('start')"><Play :size="18"/> بدء اختبار جديد</button>
          <button class="welcome-library" @click="emit('libraries')"><BookOpen :size="18"/> تصفّح المكتبات</button>
        </div>
      </div>
      <div class="dashboard-art" aria-hidden="true"><img :src="quizArtwork" alt=""></div>
    </section>

    <section v-if="active" class="panel dashboard-resume">
      <span class="icon-box"><Play :size="18" aria-hidden="true"/></span>
      <div class="dashboard-resume-copy">
        <h2>اختبار غير مكتمل</h2>
        <p class="muted"><bdi>{{active.name}}</bdi> · {{active.title}} · {{arabicNumber.format(activeAnswered)}} من {{arabicNumber.format(active.questions.length)}} إجابة</p>
      </div>
      <button class="primary" @click="emit('resume')">استكمال الاختبار <ArrowLeft :size="16"/></button>
    </section>

    <div class="panel row wrap between">
      <div class="row wrap">
        <button @click="emit('practice')">التدريب السريع</button>
        <button @click="emit('custom')">إنشاء تدريب مخصص</button>
        <button @click="emit('people')">إدارة المتسابقين</button>
        <button @click="emit('levels')">مستويات الاختبارات</button>
      </div>
      <label v-if="participants.length">إحصائيات المتسابق
        <select v-model="person"><option value="">الجميع</option><option v-for="item in participants" :key="item.id" :value="item.id">{{item.name}}</option></select>
      </label>
    </div>
    <dl class="dashboard-metrics" aria-label="ملخص النشاط">
      <div v-for="metric in metrics" :key="metric.label" class="panel dashboard-metric" :style="{'--metric-tint':metric.tone}">
        <dt>{{metric.label}}</dt>
        <dd>{{arabicNumber.format(metric.count)}}</dd>
        <span class="dashboard-metric-icon" aria-hidden="true"><component :is="metric.icon" :size="21"/></span>
      </div>
    </dl>

    <div class="dashboard-overview">
      <section class="panel dashboard-chart" aria-labelledby="dashboard-trend-title">
        <div class="dashboard-panel-heading">
          <span class="icon-box" aria-hidden="true"><ChartNoAxesCombined :size="19"/></span>
          <div class="dashboard-panel-title">
            <h2 id="dashboard-trend-title">تطوّر النتائج</h2>
            <p class="muted" v-if="scoreTrend.length">آخر {{arabicNumber.format(scoreTrend.length)}} نتائج مصحّحة</p>
          </div>
          <div v-if="average!==null" class="dashboard-average">
            <strong>{{percent(average)}}</strong><span>متوسط النتائج</span>
          </div>
        </div>
        <div v-if="scoreTrend.length" class="dashboard-graph">
          <div class="dashboard-guide" aria-hidden="true">
            <span v-for="tick in [100,75,50,25,0]" :key="tick">{{percent(tick)}}</span>
          </div>
          <div class="dashboard-bars">
            <button
              v-for="({result,score},index) in scoreTrend"
              :key="result.id"
              type="button"
              class="dashboard-bar-action"
              :class="{'latest-score':index===scoreTrend.length-1}"
              :style="{'--score-height':score.percent+'%'}"
              :aria-label="percent(score.percent)+'، '+date(result.ended)"
              @click="emit('result',result.id)"
            >
              <span class="dashboard-bar-fill" aria-hidden="true"/>
              <span class="dashboard-bar-tooltip" aria-hidden="true">{{percent(score.percent)}}</span>
            </button>
          </div>
          <div v-if="scoreTrend.length>1" class="dashboard-graph-range muted" aria-hidden="true"><span>الأقدم</span><span>الأحدث</span></div>
        </div>
        <div v-else class="dashboard-empty">
          <span class="dashboard-empty-icon"><ChartNoAxesCombined :size="26" aria-hidden="true"/></span>
          <p>ستظهر درجات الاختبارات المصحّحة هنا.</p>
        </div>
      </section>

      <section class="panel dashboard-recent" aria-labelledby="dashboard-recent-title">
        <div class="dashboard-panel-heading">
          <span class="icon-box" aria-hidden="true"><History :size="19"/></span>
          <div class="dashboard-panel-title"><h2 id="dashboard-recent-title">آخر الاختبارات</h2></div>
          <button class="text-button" @click="emit('history')">عرض السجل <ArrowLeft :size="15"/></button>
        </div>
        <div v-if="recent.length" class="dashboard-recent-list">
          <button v-for="{result,score} in recent" :key="result.id" @click="emit('result',result.id)">
            <img v-if="result.avatar" :src="result.avatar" alt="" class="dashboard-player-avatar">
            <span v-else class="dashboard-player-avatar"><Users :size="18" aria-hidden="true"/></span>
            <span class="dashboard-player-info">
              <strong dir="auto">{{result.name}}</strong>
              <small>{{date(result.ended)}}</small>
            </span>
            <span class="dashboard-result-score" :class="{pending:score.pending}">{{score.pending ? 'تصحيح يدوي' : percent(score.percent)}}</span>
          </button>
        </div>
        <div v-else class="dashboard-empty">
          <span class="dashboard-empty-icon"><ClipboardCheck :size="26" aria-hidden="true"/></span>
          <p>لا توجد اختبارات مكتملة بعد.</p>
        </div>
      </section>
    </div>

    <section v-if="weaknesses.length" class="panel stack">
      <h2>أقسام تحتاج تدريبًا</h2>
      <ul><li v-for="group in weaknesses" :key="group.label">{{group.label}} · {{percent(group.percent)}}</li></ul>
    </section>
    <section class="panel dashboard-libraries" aria-labelledby="dashboard-libraries-title">
      <div class="dashboard-panel-heading">
        <span class="icon-box" aria-hidden="true"><BookOpen :size="19"/></span>
        <div class="dashboard-panel-title"><h2 id="dashboard-libraries-title">مكتباتي</h2></div>
        <button class="text-button" @click="emit('libraries')">عرض المكتبات <ArrowLeft :size="15"/></button>
      </div>
      <div v-if="latestLibraries.length" class="dashboard-library-grid">
        <button v-for="library in latestLibraries" :key="library.id" class="dashboard-library-card" @click="emit('open-library',library.id)">
          <img v-if="library.image" class="dashboard-library-image" :src="library.image" alt="" loading="lazy">
          <LibraryIcon v-else :name="library.icon" :color="library.color" compact/>
          <span class="dashboard-library-label">
            <strong dir="auto">{{library.name}}</strong>
            <small>{{arabicNumber.format(library.questions.length)}} سؤال</small>
          </span>
          <ArrowLeft :size="16" aria-hidden="true"/>
        </button>
      </div>
      <div v-else class="dashboard-empty">
        <span class="dashboard-empty-icon"><BookOpen :size="26" aria-hidden="true"/></span>
        <button class="text-button" @click="emit('create-library')"><Plus :size="16"/> أنشئ مكتبتك الأولى</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dashboard {display:grid;gap:clamp(.85rem,2vw,1.3rem);min-width:0}
.dashboard-welcome {
  position:relative;
  display:grid;
  grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);
  align-items:center;
  overflow:hidden;
  isolation:isolate;
  min-height:15rem;
  border:1px solid color-mix(in srgb,var(--accent) 33%,var(--border));
  border-radius:1.35rem;
  background:radial-gradient(ellipse at 12% 53%,color-mix(in srgb,var(--accent) 17%,var(--hero)),transparent 68%),var(--hero);
  color:var(--hero-text);
}
.dashboard-welcome-copy {display:grid;gap:.85rem;padding:clamp(1.2rem,4vw,2.5rem);z-index:1}
.dashboard-welcome h1 {font-size:clamp(2rem,5vw,3.5rem);letter-spacing:-.02em}
.dashboard-welcome h1 span {color:var(--hero-accent)}
.dashboard-welcome p {font-weight:500;color:var(--hero-muted)}
.welcome-library {background:color-mix(in srgb,var(--hero-accent) 8%,var(--hero));color:var(--hero-text);border-color:color-mix(in srgb,var(--hero-accent) 29%,var(--hero))}
.dashboard-art {position:relative;align-self:stretch;min-height:0;overflow:hidden}
.dashboard-art img {
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  object-fit:contain;
  transform:scale(1.09);
  mask-image:radial-gradient(ellipse 54% 61%,black 66%,transparent 100%);
}
:root:is([data-theme=light],[data-theme=coffee]) .dashboard-art img {mix-blend-mode:multiply;opacity:.83}
:root[data-theme=coffee] .dashboard-art img {filter:sepia(.7) hue-rotate(337deg)}
.dashboard-resume {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:.75rem;
  border-color:color-mix(in srgb,var(--accent) 30%,var(--border));
}
.dashboard-resume > .icon-box {flex:none}
.dashboard-resume-copy {flex:1 1 10rem;min-width:0}
.dashboard-resume-copy p {margin-block-start:.2rem}
.dashboard-metrics {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.7rem;margin:0}
.dashboard-metric {
  display:grid;
  grid-template-columns:auto minmax(0,1fr);
  grid-template-rows:auto 1fr;
  align-items:center;
  gap:.2rem .7rem;
  padding:clamp(.7rem,2vw,1.15rem);
}
.dashboard-metric dt {grid-column:2;color:var(--muted);font-size:.86rem;font-weight:700;line-height:1.35}
.dashboard-metric dd {grid-column:2;margin:0;color:var(--text);font-size:1.65rem;font-weight:800;line-height:1}
.dashboard-metric-icon {
  grid-row:1 / 3;
  grid-column:1;
  display:grid;
  place-items:center;
  width:2.6rem;
  aspect-ratio:1;
  border-radius:.8rem;
  background:color-mix(in srgb,var(--metric-tint) 13%,var(--field));
  color:var(--metric-tint);
}
.dashboard-overview {display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:1rem}
.dashboard-panel-heading {display:flex;align-items:center;gap:.65rem;min-width:0}
.dashboard-panel-heading .icon-box {flex:none}
.dashboard-panel-heading .text-button {flex:none}
.dashboard-panel-title {flex:1;min-width:0}
.dashboard-panel-title .muted {font-size:.83rem}
.dashboard-average {display:grid;gap:.05rem;text-align:end;flex:none;padding-inline-start:.5rem}
.dashboard-average strong {font-size:1.43rem;line-height:1.05;color:var(--accent-text)}
.dashboard-average span {font-size:.75rem;color:var(--muted)}
.dashboard-chart,.dashboard-recent,.dashboard-libraries {display:grid;gap:.9rem;align-content:start}
.dashboard-chart,.dashboard-recent {min-height:15.25rem}
.dashboard-graph {
  display:grid;
  grid-template-columns:auto minmax(0,1fr);
  gap:.35rem .52rem;
  min-width:0;
  padding-block-start:.6rem;
}
.dashboard-guide {
  display:flex;
  flex-direction:column;
  justify-content:space-between;
  font-size:.76rem;
  color:var(--muted);
  line-height:1;
  transform:translateY(-.35rem);
}
.dashboard-bars {
  display:grid;
  grid-auto-columns:minmax(0,1fr);
  grid-auto-flow:column;
  min-width:0;
  height:8rem;
  padding-inline:.25rem;
  border-bottom:1px solid var(--border);
  background:repeating-linear-gradient(to bottom,var(--border) 0 1px,transparent 1px 25%);
}
.dashboard-bar-action {
  position:relative;
  align-items:end;
  justify-content:center;
  min-height:0;
  height:100%;
  padding:0;
  border:0;
  background:none;
}
.dashboard-bar-action:hover:not(:disabled),.dashboard-bar-action:focus-visible {background:color-mix(in srgb,var(--accent) 8%,transparent)}
.dashboard-bar-fill {
  display:block;
  width:min(58%,1.8rem);
  height:max(3px,var(--score-height));
  border-radius:.42rem .42rem 0 0;
  background:var(--control-accent);
}
.latest-score .dashboard-bar-fill {
  background:linear-gradient(to top,var(--control-accent),var(--accent-text));
  box-shadow:0 0 .7rem color-mix(in srgb,var(--control-accent) 26%,transparent);
}
.dashboard-bar-tooltip {
  position:absolute;
  bottom:calc(min(84%,var(--score-height)) + .2rem);
  inset-inline-start:50%;
  transform:translateX(50%);
  border:1px solid var(--border);
  border-radius:.35rem;
  background:var(--field);
  color:var(--text);
  padding:.13rem .25rem;
  font-size:.75rem;
  white-space:nowrap;
  opacity:0;
  pointer-events:none;
}
.dashboard-bar-action:is(:hover,:focus-visible) .dashboard-bar-tooltip {opacity:1}
.dashboard-graph-range {grid-column:2;display:flex;justify-content:space-between;font-size:.78rem}
.dashboard-recent-list {display:grid;gap:.52rem}
.dashboard-recent-list button,.dashboard-library-card {
  width:100%;
  min-width:0;
  min-height:3.5rem;
  justify-content:flex-start;
  padding:.55rem .68rem;
  gap:.65rem;
  text-align:start;
}
.dashboard-player-avatar,.dashboard-library-image {width:2.45rem;height:2.45rem;object-fit:cover;flex:none;border-radius:.72rem}
span.dashboard-player-avatar {display:grid;place-items:center;color:var(--muted);background:var(--card)}
.dashboard-player-info,.dashboard-library-label {display:grid;gap:.2rem;flex:1;min-width:0;overflow-wrap:anywhere}
.dashboard-player-info small,.dashboard-library-label small {color:var(--muted);font-size:.77rem;font-weight:500}
.dashboard-result-score {
  padding:.33rem .45rem;
  border-radius:.5rem;
  flex:none;
  font-size:.88rem;
  background:color-mix(in srgb,var(--accent) 12%,var(--card));
  color:var(--accent-text);
}
.dashboard-result-score.pending {background:color-mix(in srgb,var(--warn) 15%,var(--card));color:var(--warn);font-size:.73rem}
.dashboard-library-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:.65rem}
.dashboard-library-card > svg {color:var(--muted)}
.dashboard-empty {
  display:grid;
  place-items:center;
  align-content:center;
  gap:.55rem;
  min-height:8rem;
  padding:.7rem;
  border:1px dashed var(--border);
  border-radius:.75rem;
  color:var(--muted);
  text-align:center;
}
.dashboard-empty-icon {
  display:grid;
  place-items:center;
  width:2.8rem;
  aspect-ratio:1;
  border-radius:.8rem;
  background:var(--field);
  color:var(--accent-text);
}
@media(max-width:840px) {
  .dashboard-overview {grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
}
@media(max-width:720px) {
  .dashboard-overview {grid-template-columns:minmax(0,1fr);gap:.8rem}
  .dashboard-art img {transform:scale(1.18)}
  .dashboard-metrics {grid-template-columns:repeat(2,minmax(0,1fr))}
  .dashboard-chart,.dashboard-recent {min-height:0}
}
@media(max-width:520px) {
  .dashboard-welcome {grid-template-columns:minmax(0,1fr)}
  .dashboard-welcome-copy {padding-block-end:0}
  .dashboard-art {height:10.3rem}
  .dashboard-art img {transform:scale(1.13);mask-image:radial-gradient(ellipse 37% 58%,black 66%,transparent 100%)}
  .dashboard-panel-heading {gap:.48rem}
  .dashboard-panel-heading .icon-box {width:2rem;height:2rem}
  .dashboard-panel-heading h2 {font-size:1.12rem}
  .dashboard-panel-heading .text-button {min-height:34px;font-size:.87rem}
  .dashboard-metric-icon {width:2.1rem}
  .dashboard-metric-icon svg {width:1rem}
  .dashboard-metric dd {font-size:1.4rem}
  .dashboard-resume button {width:100%}
}
</style>
