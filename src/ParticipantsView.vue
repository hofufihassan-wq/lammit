<script setup>
import { computed, ref } from 'vue'
import { date, id, summary } from './model'
import { participantPerformance, sectionPerformance } from './performance'
import { imageFile } from './storage'

const props=defineProps({participants:Array,results:Array,libraries:Array,active:Object})
const emit=defineEmits(['save','remove','open-result','train-errors'])
const selected=ref('')
const draft=ref(null)
const error=ref('')
const person=computed(()=>props.participants.find(item=>item.id===selected.value))
const history=computed(()=>props.results.filter(run=>run.participantId===selected.value).sort((a,b)=>b.ended-a.ended))
const score=computed(()=>participantPerformance(history.value))
const sections=computed(()=>sectionPerformance(history.value,props.libraries))
const latestErrors=computed(()=>history.value.find(run=>!summary(run).pending && summary(run).wrong))
function open(item) { selected.value=item.id;draft.value=null;error.value='' }
function edit(item) { draft.value=item ? {...item} : {id:id(),name:'',avatar:'',archived:false};error.value='' }
async function attach(event) {
  const target=draft.value
  try {
    const avatar=await imageFile(event.target.files[0])
    if (target===draft.value && avatar) target.avatar=avatar
  } catch (err) {error.value=err.message}
}
function save() {
  if (!draft.value.name.trim()) return
  const value={...draft.value,name:draft.value.name.trim()}
  emit('save',value)
  open(value)
}
function remove() {
  if (!person.value || history.value.length || props.active?.participantId===person.value.id) return
  if (confirm('حذف ملف المتسابق؟')) { emit('remove',person.value.id);selected.value='' }
}
</script>

<template>
  <section class="stack">
    <header class="row wrap between"><h1>المتسابقون</h1><button class="primary" @click="edit()">إضافة متسابق</button></header>
    <div v-if="participants.length" class="panel row wrap" aria-label="ملفات المتسابقين">
      <button v-for="item in participants" :key="item.id" :aria-pressed="selected===item.id" @click="open(item)">
        <img v-if="item.avatar" :src="item.avatar" class="avatar" alt=""> {{item.name}}<small v-if="item.archived">· مؤرشف</small>
      </button>
    </div>
    <p v-else-if="!draft" class="panel muted">ستظهر هنا ملفات المتسابقين ونتائجهم.</p>
    <form v-if="draft" class="panel stack" @submit.prevent="save">
      <label>اسم المتسابق<input v-model="draft.name" required maxlength="100"></label>
      <img v-if="draft.avatar" :src="draft.avatar" class="avatar" alt="صورة المتسابق">
      <label>الصورة<input type="file" accept="image/*" @change="attach"></label>
      <button v-if="draft.avatar" type="button" class="align-start" @click="draft.avatar=''">إزالة الصورة</button>
      <p v-if="error" class="error" role="alert">{{error}}</p>
      <div class="row wrap"><button class="primary" type="submit">حفظ المتسابق</button><button type="button" @click="draft=null">إلغاء</button></div>
    </form>
    <section v-else-if="person" class="panel stack">
      <div class="row wrap between"><h2>{{person.name}}</h2><div class="row wrap">
        <button @click="edit(person)">تعديل الملف</button>
        <button @click="emit('save',{...person,archived:!person.archived})">{{person.archived?'إلغاء الأرشفة':'أرشفة'}}</button>
        <button v-if="!history.length && active?.participantId!==person.id" @click="remove">حذف المتسابق</button>
      </div></div>
      <dl class="profile-metrics">
        <div><dt>أفضل نتيجة</dt><dd>{{score.highest==null ? '—' : score.highest+'٪'}}</dd></div>
        <div><dt>متوسط النتائج</dt><dd>{{score.average==null ? '—' : score.average+'٪'}}</dd></div>
        <div><dt>متوسط الوقت لكل إجابة</dt><dd>{{score.secondsPerAnswer==null ? '—' : score.secondsPerAnswer+' ثانية'}}</dd></div>
        <div><dt>المكافآت المسحوبة</dt><dd>{{score.rewards}}</dd></div>
      </dl>
      <button v-if="latestErrors" class="align-start" @click="emit('train-errors',latestErrors)">تدريب آخر الأخطاء</button>
      <details v-if="sections.length"><summary>الإتقان حسب القسم</summary>
        <ul class="stack"><li v-for="group in sections" :key="group.label">{{group.label}} · {{group.correct}} من {{group.total}} · {{group.percent}}٪</li></ul>
      </details>
      <h3>سجل الاختبارات</h3>
      <p v-if="!history.length" class="muted">لا توجد اختبارات لهذا المتسابق.</p>
      <div v-for="run in history" :key="run.id" class="row wrap between">
        <button @click="emit('open-result',run.id)">{{run.title}} · {{date(run.ended)}}</button>
        <span>{{summary(run).pending ? 'بانتظار التصحيح' : summary(run).percent+'٪'}}</span>
      </div>
    </section>
  </section>
</template>

<style scoped>
.profile-metrics {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:.75rem;margin:0}
.profile-metrics div {padding:.65rem;background:var(--field);border-radius:9px}
.profile-metrics dd {margin:0;font-weight:800}
</style>
