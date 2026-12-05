<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowLeft, CheckCircle2, CircleX, ClipboardList, Clock3, Grid3X3, List, MinusCircle, Printer, RotateCcw, Trophy, Star } from '@lucide/vue'
import RewardWheel from './RewardWheel.vue'
import { feedback, feedbackTier } from './audio-policy'
import { correctAnswer, date, displayAnswer, duration, quizLevels, statuses, summary } from './model'
import { resultWheel } from './reward-wheel'
import { levelOutcome } from './levels'
import { arithmeticParts, numericKind } from './numeric'

const props = defineProps({result:Object,settings:Object,fresh:Boolean,savingReward:Boolean})
const emit = defineEmits(['retry','go','grade','layout','spin'])
const filter = ref('')
watch(() => props.result.id, () => { filter.value='' })

const totals = computed(() => summary(props.result))
const levelStatus=computed(()=>levelOutcome(props.result))
const statusIcons={correct:CheckCircle2,wrong:CircleX,blank:MinusCircle,pending:Clock3}
const levelLabels={passed:'اجتاز المستوى',failed:'لم يجتز المستوى',pending:'الاجتياز بانتظار التصحيح'}
const perfect = computed(() => feedbackTier(totals.value)==='perfect')
const reward = computed(()=>props.settings.reward || (props.settings.celebrate?'confetti':'none'))
const celebrate = computed(() => props.fresh && perfect.value && decoration.value!=='none' && props.settings.effects && props.settings.motion && props.result.options.effects)
const rewardText = computed(()=>props.result.rewardText ?? props.settings.rewardText)
const decoration = computed(()=>props.result.reward || reward.value)
const score = computed(() => Number(totals.value.points.toFixed(2)))
const reviewLayout = computed(() => props.settings.reviewLayout==='grid' ? 'grid' : 'list')
const overview = computed(() => props.result.questions.map((q,i)=>{
  const row=props.result.rows[i]
  const numeric=numericKind(q)
  return {
    q,i,row,
    expression:numeric ? arithmeticParts(q.text) : null,
    answer:displayAnswer(q,props.result.answers[q.id]),
    correct:row.state==='wrong' ? correctAnswer(q) || 'خيار مصوّر' : '',
    direction:numeric ? 'ltr' : 'auto'
  }
}))
const rows = computed(() => props.result.questions.flatMap((q,i) => {
  const row = props.result.rows[i]
  if (!props.settings.review && row.state!=='pending') return []
  if (props.settings.review && filter.value && row.state!==filter.value) return []
  return [{q,i,row}]
}))
const distribution = computed(() => Object.entries(statuses).map(([key,label]) => ({
  key, label, count:totals.value[key], fraction:100*totals.value[key]/props.result.questions.length
})))
const confettiPieces = Array.from({length:28}, (_, i) => ({
  '--offset': `${(11 + i*53) % 98}%`,
  '--drift': `${(i%7-3)*2.1}rem`,
  '--spin': `${180+i%5*90}deg`,
  '--delay': `${i%9*37}ms`,
  '--piece-color': ['var(--accent)','var(--accent-text)','var(--good)','var(--warn)','var(--bad)'][i%5]
}))
const print = () => window.print()
</script>

<template>
  <div class="stack result">
    <section class="panel stack" aria-labelledby="result-questions-heading">
      <div class="row between wrap">
        <h2 id="result-questions-heading">ملخص الأسئلة</h2>
        <strong>{{totals.correct}} من {{result.questions.length}} إجابات صحيحة</strong>
      </div>
      <ol class="result-question-grid" role="list" tabindex="0">
        <li v-for="{q,i,row,expression,answer,correct,direction} in overview" :key="q.id" :class="[row.state,{'long-question':q.image || q.text.length>65}]">
          <div class="row wrap between overview-index">
            <strong>السؤال <bdi>{{i+1}}</bdi></strong>
            <span class="overview-status"><component :is="statusIcons[row.state]" :size="17" aria-hidden="true"/>{{statuses[row.state]}}</span>
          </div>
          <h3 dir="auto">
            <template v-if="expression">{{expression.before}}<bdi dir="ltr">{{expression.expression}}</bdi>{{expression.after}}</template>
            <template v-else>{{q.text}}</template>
          </h3>
          <img v-if="q.image" :src="q.image" alt="صورة السؤال" class="overview-image" loading="lazy">
          <dl>
            <div v-if="row.state!=='blank'"><dt>إجابتك</dt><dd :dir="direction">{{answer || '—'}}</dd></div>
            <div v-if="correct"><dt>الصحيحة</dt><dd :dir="direction">{{correct}}</dd></div>
          </dl>
        </li>
      </ol>
    </section>
    <section class="panel result-hero" :class="{'perfect-score':perfect}">
      <div v-if="celebrate && decoration==='confetti'" :key="result.id" class="confetti" aria-hidden="true">
        <i v-for="(style,i) in confettiPieces" :key="i" :style="style"></i>
      </div>
      <div class="result-identity stack">
        <div class="result-trophy"><Trophy :size="27"/></div>
        <div class="stack compact">
          <h1>نتيجة الاختبار</h1>
          <p class="result-participant">{{result.name}} · {{result.title}}<template v-if="result.levelInfo || result.level"> · {{result.levelInfo?.name || quizLevels[result.level]}}</template></p>
          <p class="muted">{{date(result.ended)}}</p>
        </div>
        <p class="result-message">
          {{totals.pending ? 'توجد إجابات تنتظر التصحيح اليدوي.' : feedback[feedbackTier(totals)]?.phrase || 'كل مراجعة فرصة لتثبيت ما تعلّمته.'}}
        </p>
        <p v-if="levelStatus" class="row wrap"><strong>{{levelLabels[levelStatus]}}</strong><span class="muted">المطلوب {{result.levelInfo.pass}}٪</span></p>
        <p v-if="levelStatus==='passed' && result.levelInfo.reward" class="reward-text row"><Trophy :size="19" aria-hidden="true"/>{{result.levelInfo.reward}}</p>
        <div v-if="perfect && decoration==='stars'" class="reward-stars row" :class="{sparkle:celebrate}" role="status">
          <Star v-for="n in 3" :key="n" :size="n===2?26:19" aria-hidden="true"/>
          <strong>{{rewardText || 'مكافأة الدرجة الكاملة'}}</strong>
        </div>
        <p v-else-if="perfect && decoration==='confetti' && rewardText" class="reward-text">{{rewardText}}</p>
      </div>
      <div class="result-score">
        <strong v-if="totals.pending" class="pill">نتيجة غير نهائية</strong>
        <div v-if="settings.charts" class="score-ring" :style="{'--ring':`conic-gradient(var(--control-accent) ${totals.percent}%, var(--field) 0)`}"><strong>{{totals.percent}}٪</strong></div>
        <strong v-else class="score-text">{{totals.percent}}٪</strong>
        <bdi class="muted">{{score}} من {{totals.possible}}</bdi>
      </div>
    </section>

    <RewardWheel v-if="perfect && decoration==='wheel'" :key="result.id" :config="resultWheel(result,settings)"
      :winner="savingReward ? undefined : result.wheelWinner" :animate="settings.motion" :saving="savingReward" @spin="emit('spin',result.id)"/>

    <section v-if="result.mode==='speed'" class="panel row wrap" aria-label="تقرير تحدي السرعة">
      <strong>{{totals.correct}} إجابة صحيحة</strong>
      <span>الدقة {{totals.correct+totals.wrong ? Math.round(100*totals.correct/(totals.correct+totals.wrong)) : 0}}٪</span>
      <span>{{result.elapsed ? Math.round((totals.correct+totals.wrong)*60/result.elapsed) : 0}} إجابة في الدقيقة</span>
    </section>
    <p v-if="result.mode==='errors'" class="panel">أتقن المتسابق {{totals.correct}} من {{result.questions.length}} مسألة من أخطائه السابقة.</p>
    <div class="result-metrics">
      <div class="panel metric correct"><span class="metric-icon"><CheckCircle2 :size="20"/></span><span>صحيحة</span><strong>{{totals.correct}}</strong></div>
      <div class="panel metric wrong"><span class="metric-icon"><CircleX :size="20"/></span><span>خاطئة</span><strong>{{totals.wrong}}</strong></div>
      <div class="panel metric blank"><span class="metric-icon"><ClipboardList :size="20"/></span><span>متروكة</span><strong>{{totals.blank}}</strong></div>
      <div v-if="totals.pending" class="panel metric pending"><span class="metric-icon"><ClipboardList :size="20"/></span><span>بانتظار التصحيح</span><strong>{{totals.pending}}</strong></div>
      <div v-if="settings.duration" class="panel metric"><span class="metric-icon"><Clock3 :size="20"/></span><span>الوقت المستغرق</span><strong><bdi>{{duration(result.elapsed)}}</bdi></strong></div>
    </div>

    <div class="row wrap result-actions"><button class="primary" @click="emit('retry',false)"><RotateCcw :size="17"/> إعادة الاختبار</button><button :disabled="!totals.wrong" @click="emit('retry',true)">اختبار الأسئلة الخاطئة</button><button @click="print"><Printer :size="17"/> طباعة النتيجة</button><button @click="emit('go','history')">سجل الاختبارات</button><button @click="emit('go','home')">الرئيسية <ArrowLeft :size="17"/></button></div>

    <section v-if="settings.charts" class="panel stack distribution">
      <h2>توزيع الإجابات</h2>
      <div class="distribution-bar" aria-hidden="true">
        <span v-for="segment in distribution" :key="segment.key" :class="segment.key" :style="{width:segment.fraction+'%'}"></span>
      </div>
      <div class="row wrap">
        <span v-for="segment in distribution" :key="segment.key" class="legend-item" :class="segment.key"><i/>{{segment.label}} · {{segment.count}}</span>
      </div>
    </section>

    <section v-if="settings.review || totals.pending" class="stack">
      <div class="review-heading">
        <h2>مراجعة الإجابات</h2>
        <div v-if="settings.review" class="review-controls">
          <select v-model="filter" aria-label="تصفية الإجابات"><option value="">كل الأسئلة</option><option v-for="(label,key) in statuses" :key="key" :value="key">{{label}}</option></select>
          <div class="layout-selector" role="group" aria-label="طريقة عرض المراجعة">
            <button :aria-pressed="reviewLayout==='list'" @click="emit('layout','list')"><List :size="17"/> قائمة</button>
            <button :aria-pressed="reviewLayout==='grid'" @click="emit('layout','grid')"><Grid3X3 :size="17"/> جدول</button>
          </div>
        </div>
      </div>
      <div v-if="rows.length" class="review-cards" :class="{'grid-layout':reviewLayout==='grid'}">
        <article v-for="{q,i,row} in rows" :key="q.id" class="panel review-row" :class="row.state">
          <header class="review-card-heading">
            <bdi class="review-index">{{i+1}}</bdi>
            <h3 dir="auto">{{q.text}}</h3>
          </header>
          <div class="review-status"><span class="pill">{{statuses[row.state]}}</span><bdi class="muted">{{row.points}} / {{q.points}}</bdi></div>
          <img v-if="q.image" class="question-image" :src="q.image" alt="صورة السؤال">
          <ul v-if="q.options.length" class="review-options"><li v-for="o in q.options" :key="o.id">{{o.text}}<img v-if="o.image" class="attachment" :src="o.image" alt="صورة الخيار"></li></ul>
          <dl class="review-answers">
            <div><dt>إجابة المتسابق</dt><dd dir="auto">{{displayAnswer(q,result.answers[q.id]) || '—'}}</dd></div>
            <div v-if="correctAnswer(q)"><dt>الإجابة الصحيحة</dt><dd dir="auto">{{correctAnswer(q)}}</dd></div>
          </dl>
          <p v-if="settings.explanations && q.explanation" class="muted review-explanation">{{q.explanation}}</p>
          <div v-if="result.wheelWinner==null && !savingReward && q.manual && result.answers[q.id]?.trim()" class="row wrap"><button @click="emit('grade',i,true)">اعتماد كإجابة صحيحة</button><button @click="emit('grade',i,false)">اعتماد كإجابة خاطئة</button></div>
        </article>
      </div>
      <p v-else class="panel muted">لا توجد إجابات بهذه الحالة.</p>
    </section>
    <details v-if="result.gradeHistory?.length" class="panel">
      <summary>سجل تعديلات التصحيح اليدوي</summary>
      <ul><li v-for="(change,index) in result.gradeHistory" :key="index">{{date(change.at)}} · {{statuses[change.previous]}} ← {{statuses[change.next]}}</li></ul>
    </details>
  </div>
</template>

<style scoped>
.result-question-grid {
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:clamp(.35rem,1.2vw,.7rem);
  inline-size:100%;
  max-block-size:min(47dvh,26rem);
  overflow-y:auto;
  margin:0 auto;
  padding:0;
  list-style:none;
}
.result-question-grid:focus-visible {outline:2px solid var(--control-accent);outline-offset:3px}
.result-question-grid li {
  display:grid;
  align-content:start;
  gap:.45rem;
  min-block-size:6.25rem;
  border:1px solid var(--border);
  border-block-start:2px solid var(--status);
  border-radius:.7rem;
  padding:clamp(.45rem,1.15vw,.8rem);
  background:var(--field);
  overflow-wrap:anywhere;
}
.overview-index {font-size:.82rem;gap:.22rem}
.overview-status {display:inline-flex;gap:.24rem;align-items:center;color:var(--status);font-weight:700}
.overview-status svg {flex:none}
.overview-image {max-block-size:7rem;object-fit:contain;border-radius:.45rem}
.result-question-grid h3 {font-size:clamp(.92rem,2.3vw,1.16rem)}
.result-question-grid dl {display:grid;gap:.25rem;margin:0;font-size:.9rem}
.result-question-grid dl div {display:flex;flex-wrap:wrap;column-gap:.35rem}
.result-question-grid dt {color:var(--muted)}
.result-question-grid dd {margin:0;font-weight:700;white-space:pre-wrap}
.result-hero {
  position:relative;
  isolation:isolate;
  overflow:hidden;
  justify-content:space-between;
  padding:clamp(1.3rem,4vw,3rem);
  background:radial-gradient(ellipse at 12% 50%, color-mix(in srgb,var(--accent) 21%,transparent),transparent 62%),var(--card);
  border-color:color-mix(in srgb,var(--accent) 38%,var(--border));
}
.result-identity {flex:1 1 15rem}
.result-participant {font-weight:700;font-size:1.1rem}
.result-trophy {
  display:grid;
  width:3.15rem;
  aspect-ratio:1;
  place-items:center;
  border-radius:1rem;
  color:var(--accent-text);
  background:color-mix(in srgb,var(--accent) 17%,var(--card));
}
.perfect-score .result-trophy {
  color:var(--good);
  background:color-mix(in srgb,var(--good) 14%,var(--card));
}
.result-score {
  display:grid;
  gap:.65rem;
  justify-items:center;
  margin-inline:clamp(0rem,4vw,2rem);
  font-weight:700;
}
.result-score .score-ring {box-shadow:0 0 0 .5rem color-mix(in srgb,var(--accent) 9%,transparent)}
.result-message {color:var(--accent-text);font-weight:700}
.result-metrics {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr));
  gap:.65rem;
}
.result-metrics .metric {grid-template-columns:minmax(0,1fr) auto}
.metric .metric-icon {
  display:grid;
  place-items:center;
  grid-column:2;
  grid-row:1/3;
  width:2.4rem;
  aspect-ratio:1;
  border-radius:.75rem;
  background:color-mix(in srgb,var(--status,var(--accent)) 14%,var(--card));
  color:var(--status,var(--accent-text));
}
.distribution {gap:.65rem}
.distribution-bar {display:flex;overflow:hidden;height:.7rem;border-radius:999px;background:var(--field)}
.distribution-bar span {flex:none;background:var(--status)}
.review-heading,.review-controls {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:.65rem;
  min-width:0;
}
.review-heading {justify-content:space-between}
.review-controls select {width:auto;flex:1 1 auto}
.layout-selector {display:flex;align-items:center;gap:.25rem}
.layout-selector button {padding-inline:.65rem;white-space:nowrap}
.layout-selector button[aria-pressed=true] {
  color:var(--accent-text);
  border-color:var(--control-accent);
  background:color-mix(in srgb,var(--accent) 12%,var(--card));
}
.review-cards {display:grid;gap:.85rem;grid-template-columns:minmax(0,1fr);align-items:start}
.review-cards.grid-layout {grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch}
.review-row {display:grid;gap:.7rem;align-content:start}
.review-card-heading {display:flex;align-items:start;gap:.6rem}
.review-index {
  display:grid;
  place-items:center;
  min-width:1.8rem;
  min-height:1.8rem;
  flex:none;
  padding:.12rem .3rem;
  border-radius:.5rem;
  background:var(--field);
  color:var(--muted);
  font-weight:700;
}
.review-card-heading h3 {padding-block:.2rem}
.review-status {display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;font-size:.9rem}
.review-status .pill {padding:.2rem .55rem;max-width:100%;white-space:normal}
.review-options {
  display:flex;
  flex-wrap:wrap;
  gap:.35rem .7rem;
  margin:0;
  padding:0;
  list-style:none;
}
.review-options li {
  border:1px solid var(--border);
  border-radius:.5rem;
  padding:.25rem .5rem;
  max-width:100%;
  overflow-wrap:anywhere;
}
.review-answers {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));
  gap:.55rem;
  margin:0;
}
.review-answers div {
  overflow-wrap:anywhere;
  min-width:0;
  padding:.6rem;
  border-radius:.65rem;
  background:var(--field);
}
.review-answers dt {font-weight:700;font-size:.9rem;color:var(--muted)}
.review-answers dd {margin:0;white-space:pre-wrap}
.review-explanation {white-space:pre-wrap}
.confetti {pointer-events:none;position:absolute;inset:0;overflow:hidden;z-index:2}
.confetti i {
  position:absolute;
  top:-1.1rem;
  inset-inline-start:var(--offset);
  width:.52rem;
  height:.9rem;
  border-radius:.12rem;
  background:var(--piece-color);
  animation:scatter 1.6s var(--delay) ease-out both;
}
.confetti i:nth-child(3n) {border-radius:50%;height:.52rem}
@keyframes scatter {
  0% {opacity:0;transform:translate3d(0,-1rem,0)}
  15% {opacity:.95}
  74% {opacity:.85}
  100% {opacity:0;transform:translate3d(var(--drift),19rem,0) rotate(var(--spin))}
}
@media(max-width:760px) {
  .result-metrics {grid-template-columns:repeat(2,minmax(0,1fr))}
  .review-cards.grid-layout {grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:540px) {
  .result-question-grid .long-question {grid-column:span 2}
  .result-hero {justify-content:center;text-align:center}
  .result-trophy {justify-self:center}
  .result-identity {flex-basis:100%}
  .result-score .score-ring {width:112px}
  .review-controls {width:100%}
  .review-cards.grid-layout {gap:.55rem}
  .grid-layout .review-row {padding:.65rem}
  .grid-layout .review-card-heading {gap:.35rem}
  .grid-layout .review-card-heading h3 {font-size:1rem}
  .grid-layout .review-index {min-width:1.4rem;min-height:1.4rem;font-size:.85rem}
  .grid-layout .review-row button {padding-inline:.5rem}
  .metric .metric-icon {width:1.8rem}
  .metric-icon svg {width:1rem}
}
@media(max-width:359px) {
  .result-question-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
  .review-cards.grid-layout {grid-template-columns:minmax(0,1fr)}
}
@media print {
  .result-hero {background:var(--card)}
  .result-question-grid {max-block-size:none;overflow:visible}
  .confetti,.review-controls {display:none}
  .review-cards.grid-layout {grid-template-columns:minmax(0,1fr)}
}
@media(prefers-reduced-motion:reduce) {
  .confetti {display:none}
}
 .reward-stars {flex-wrap:wrap;color:var(--warn)}
.reward-stars svg {fill:currentColor}
.reward-stars.sparkle svg {animation:star-pop .58s cubic-bezier(.2,.8,.2,1) both}
.reward-stars.sparkle svg:nth-child(2) {animation-delay:.12s}
.reward-stars.sparkle svg:nth-child(3) {animation-delay:.24s}
.reward-text,.reward-stars strong {overflow-wrap:anywhere}
@keyframes star-pop {from {transform:translateY(7px) scale(.2);opacity:0} to {transform:translateY(0) scale(1);opacity:1}}
</style>
