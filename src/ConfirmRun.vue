<script setup>
import { ArrowRight, Bookmark, Check, ClipboardList, Send } from '@lucide/vue'
import { answered, displayAnswer, duration } from './model'

defineProps({ run:Object, answeredCount:Number, now:Number })
defineEmits(['back','submit'])
</script>

<template>
  <section class="stack confirm-run" aria-labelledby="confirm-heading">
    <header class="confirm-heading">
      <span class="icon-box"><ClipboardList :size="24"/></span>
      <div><h1 id="confirm-heading">راجع إجاباتك</h1><p class="muted">{{run.name}} · {{run.title}}</p></div>
    </header>
    <div class="panel confirm-bar row between wrap">
      <div class="row wrap confirm-counts">
        <span class="row"><Check :size="16"/> {{answeredCount}} من {{run.questions.length}} إجابة</span>
        <span v-if="run.marked.length" class="row"><Bookmark :size="16"/> {{run.marked.length}} للمراجعة</span>
        <span v-if="run.deadline && run.options.clock" class="pill">المتبقي <bdi>{{duration(Math.max(0,Math.ceil((run.deadline-now)/1000)))}}</bdi></span>
      </div>
      <div class="row wrap confirm-actions">
        <button @click="$emit('back')"><ArrowRight :size="17"/> العودة للاختبار</button>
        <button class="primary" @click="$emit('submit')"><Send :size="17"/> تسليم الاختبار</button>
      </div>
    </div>
    <div v-if="answeredCount < run.questions.length" class="confirm-note warning" role="status">بقي {{run.questions.length-answeredCount}} سؤال بلا إجابة.</div>
    <div class="confirm-grid">
      <article v-for="(q,i) in run.questions" :key="q.id" class="panel confirm-card stack">
        <div class="row between"><span class="confirm-number">{{i+1}}</span><Bookmark v-if="run.marked.includes(q.id)" :size="17" aria-label="محدد للمراجعة"/></div>
        <h2 dir="auto">{{q.text}}</h2>
        <img v-if="q.image" class="attachment" :src="q.image" alt="صورة السؤال">
        <div class="confirm-answer" :class="{muted:!answered(run.answers[q.id],q)}">
          <small>{{answered(run.answers[q.id],q)?'إجابتك':'لم تُجب'}}</small>
          <p v-if="answered(run.answers[q.id],q)" dir="auto">{{displayAnswer(q,run.answers[q.id])}}</p>
          <template v-if="q.type!=='text'">
            <img v-for="option in q.options.filter(o=>o.id===run.answers[q.id] && o.image)" :key="option.id" class="attachment" :src="option.image" alt="صورة الإجابة المختارة">
          </template>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.confirm-heading {display:flex;align-items:center;gap:1rem;padding-block:.4rem}
.confirm-heading .icon-box {width:3.5rem;height:3.5rem;border-radius:1.1rem;flex:none}
.confirm-heading p {margin-top:.4rem}
.confirm-bar {position:sticky;top:.75rem;z-index:2;box-shadow:0 8px 24px #0002}
.confirm-counts,.confirm-actions {gap:.6rem}
.confirm-counts svg {color:var(--accent-text)}
.confirm-note {font-weight:700}
.confirm-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8rem}
.confirm-card {align-content:start;overflow-wrap:anywhere;gap:.65rem}
.confirm-card h2 {font-size:1.05rem;text-align:start}
.confirm-number {display:grid;place-items:center;width:2rem;height:2rem;border-radius:9px;background:var(--field);border:1px solid var(--border);color:var(--accent-text);font-weight:800}
.confirm-answer {border-top:1px solid var(--border);padding-top:.55rem}
.confirm-answer small {color:var(--muted)}
.confirm-answer p {white-space:pre-wrap}
@media(max-width:850px) {.confirm-grid {grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:550px) {
  .confirm-grid {grid-template-columns:1fr}
  .confirm-bar {top:.35rem;padding:.8rem}
  .confirm-actions {width:100%}
  .confirm-actions button {flex:1}
  .confirm-heading .icon-box {width:2.65rem;height:2.65rem}
}
</style>
