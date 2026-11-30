<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowLeft, Printer, RotateCcw, Trophy } from '@lucide/vue'
import { correctAnswer, date, displayAnswer, duration, statuses, summary } from './model'
const props = defineProps({result:Object,settings:Object})
const emit = defineEmits(['retry','go','grade'])
const filter = ref('')
watch(() => props.result.id,() => filter.value='')
const totals = computed(() => summary(props.result))
const rows = computed(() => props.result.questions.map((q,i) => ({q,i,row:props.result.rows[i]})).filter(x => !filter.value || x.row.state===filter.value))
const segments = computed(() => {
  const n=props.result.questions.length
  const a=100*totals.value.correct/n
  const b=a+100*totals.value.wrong/n
  const c=b+100*totals.value.blank/n
  return `conic-gradient(var(--good) 0 ${a}%,var(--bad) ${a}% ${b}%,var(--warn) ${b}% ${c}%,var(--muted) ${c}% 100%)`
})
const print = () => window.print()
</script>
<template>
  <div class="stack result">
    <section class="panel result-hero" :class="{celebrate:settings.celebrate && settings.effects && result.options.effects && totals.percent>=80 && !totals.pending}">
      <div class="stack"><div class="icon-box"><Trophy/></div><h1>نتيجة الاختبار</h1><p>{{result.name}} · {{result.title}}</p><p class="muted">{{date(result.ended)}}</p>
        <h2>{{totals.points.toFixed(2).replace(/\.?0+$/,'')}} من {{totals.possible}}</h2>
        <p>{{totals.pending ? 'توجد إجابات تنتظر التصحيح اليدوي.' : totals.percent>=80 ? 'أداء رائع! واصل التقدّم.' : 'كل مراجعة فرصة لتثبيت ما تعلّمته.'}}</p>
      </div>
      <div v-if="settings.charts" class="score-ring" :style="{'--ring':`conic-gradient(var(--accent) ${totals.percent}%, var(--field) 0)`}"><strong>{{totals.percent}}٪</strong></div><strong v-else class="score-text">{{totals.percent}}٪</strong>
    </section>
    <div class="stats-grid">
      <div class="panel metric correct"><span>صحيحة</span><strong>{{totals.correct}}</strong></div>
      <div class="panel metric wrong"><span>خاطئة</span><strong>{{totals.wrong}}</strong></div>
      <div class="panel metric blank"><span>متروكة</span><strong>{{totals.blank}}</strong></div>
      <div v-if="settings.duration" class="panel metric"><span>الوقت المستغرق</span><strong><bdi>{{duration(result.elapsed)}}</bdi></strong></div>
    </div>
    <section v-if="settings.charts" class="panel row wrap distribution">
      <div class="pie" :style="{background:segments}" role="img" :aria-label="'توزيع الإجابات: '+totals.correct+' صحيحة، '+totals.wrong+' خاطئة، '+totals.blank+' متروكة، '+totals.pending+' بانتظار التصحيح'"></div>
      <div class="stack compact"><h2>توزيع الإجابات</h2><span v-for="(label,key) in statuses" :key="key" class="legend-item" :class="key"><i/>{{label}} · {{totals[key]}}</span></div>
    </section>
    <section v-if="settings.review || totals.pending" class="stack">
      <div class="row between wrap"><h2>مراجعة الإجابات</h2><label v-if="settings.review">عرض<select v-model="filter"><option value="">كل الأسئلة</option><option v-for="(label,key) in statuses" :key="key" :value="key">{{label}}</option></select></label></div>
      <article v-for="{q,i,row} in rows.filter(x=>settings.review || x.row.state==='pending')" :key="q.id" class="panel stack review-row" :class="row.state">
        <div class="row between wrap"><h3>{{i+1}}. {{q.text}}</h3><span class="pill">{{statuses[row.state]}} · {{row.points}} / {{q.points}}</span></div>
        <img v-if="q.image" class="question-image" :src="q.image" alt="صورة السؤال">
        <ul v-if="q.options.length"><li v-for="o in q.options" :key="o.id">{{o.text}}<img v-if="o.image" class="attachment" :src="o.image" alt="صورة الخيار"></li></ul>
        <div>إجابة المتسابق: {{displayAnswer(q,result.answers[q.id]) || '—'}}</div>
        <div v-if="correctAnswer(q)">الإجابة الصحيحة: {{correctAnswer(q)}}</div>
        <p v-if="settings.explanations && q.explanation" class="muted">{{q.explanation}}</p>
        <div v-if="q.manual && result.answers[q.id]?.trim()" class="row wrap"><button @click="emit('grade',i,true)">اعتماد كإجابة صحيحة</button><button @click="emit('grade',i,false)">اعتماد كإجابة خاطئة</button></div>
      </article>
    </section>
    <div class="row wrap result-actions"><button class="primary" @click="emit('retry',false)"><RotateCcw :size="17"/> إعادة الاختبار</button><button :disabled="!totals.wrong" @click="emit('retry',true)">اختبار الأسئلة الخاطئة</button><button @click="print"><Printer :size="17"/> طباعة النتيجة</button><button @click="emit('go','history')">سجل الاختبارات</button><button @click="emit('go','home')">الرئيسية <ArrowLeft :size="17"/></button></div>
  </div>
</template>
