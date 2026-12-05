<script setup>
import { useId } from 'vue'
import { ListOrdered, Timer } from '@lucide/vue'
import { duration } from './model'
import { timeFields, timePresets } from './levels'

const props = defineProps({
  form:{type:Object,required:true},
  available:{type:Number,required:true}, time:{type:Number,required:true}, stepHeading:Boolean
})
const headingId = useId()
const radioName = useId()
const counts = [
  {value:'all',label:'جميع الأسئلة'},
  ...[5,10,20,30,50].map(value=>({value,label:value+' سؤال'})),
  {value:'custom',label:'عدد مخصص'}
]
const countDisabled = value => typeof value==='number' ? value>props.available : value==='custom' && !props.available
function setTime(value) {
  if (value==='custom') props.form.timeCustom=true
  else Object.assign(props.form,timeFields(Number(value)*60))
}
</script>

<template>
  <section class="panel quiz-timing">
    <h2 v-if="stepHeading">٤. العدد والوقت</h2>
    <div class="timing-group">
      <div class="timing-heading">
        <span class="icon-box"><ListOrdered :size="20" aria-hidden="true"/></span>
        <h2 :id="headingId">عدد الأسئلة</h2>
      </div>
      <fieldset class="timing-counts" :aria-labelledby="headingId">
        <label v-for="count in counts" :key="count.value" class="timing-count">
          <input v-model="form.size" :name="radioName" type="radio" :value="count.value" :disabled="countDisabled(count.value)">
          <span>{{count.label}}</span><small v-if="count.value==='all'" class="muted">{{available}} متاح</small>
        </label>
      </fieldset>
      <label v-if="form.size==='custom'">العدد المخصص
        <input v-model.number="form.custom" type="number" min="1" :max="Math.max(1,available)" step="1" :disabled="!available" required>
      </label>
    </div>

    <div class="timing-group">
      <div class="timing-heading">
        <span class="icon-box"><Timer :size="20" aria-hidden="true"/></span>
        <h2>وقت الاختبار الكامل</h2>
        <span v-if="time>=0" class="timing-value"><bdi v-if="time">{{duration(time)}}</bdi><template v-else>بدون مؤقت</template></span>
      </div>
      <label>مدة الاختبار
        <select :value="form.timeCustom ? 'custom' : form.timeMinutes" @change="setTime($event.target.value)">
          <option v-for="minutes in timePresets" :key="minutes" :value="minutes">{{minutes ? minutes+' دقيقة' : 'بدون وقت'}}</option>
          <option value="custom">مدة مخصصة</option>
        </select>
      </label>
      <div v-if="form.timeCustom" class="setup-format">
        <label>دقائق الاختبار
          <input v-model.number="form.timeMinutes" type="number" min="0" :max="form.mode==='speed' ? 60 : undefined" step="1" inputmode="numeric" dir="ltr">
        </label>
        <label>ثواني إضافية
          <input v-model.number="form.timeSeconds" type="number" min="0" max="59" step="1" inputmode="numeric" dir="ltr">
        </label>
      </div>
    </div>
  </section>
</template>

<style scoped>
.quiz-timing,.timing-group {display:grid;gap:1rem;min-width:0}
.quiz-timing {gap:1.15rem}
.timing-group + .timing-group {padding-block-start:1.05rem;border-top:1px solid var(--border)}
.timing-heading {display:flex;flex-wrap:wrap;align-items:center;gap:.55rem .7rem}
.timing-heading .icon-box {flex:none}
.timing-counts {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));
  gap:.4rem;
  padding:0;
  margin:0;
  border:0;
}
.timing-count {
  display:flex;
  align-items:center;
  gap:.52rem;
  min-height:2.6rem;
  padding:.4rem .65rem;
  border:1px solid var(--border);
  border-radius:.65rem;
  background:var(--field);
  cursor:pointer;
}
.timing-count:has(input:checked) {
  border-color:var(--control-accent);
  background:color-mix(in srgb,var(--accent) 13%,var(--field));
  color:var(--accent-text);
}
.timing-count:has(input:disabled) {opacity:.58;cursor:not-allowed}
.timing-value {
  display:inline-flex;
  gap:.3rem;
  align-items:center;
  margin-inline-start:auto;
  padding:.3rem .62rem;
  border-radius:.65rem;
  background:color-mix(in srgb,var(--accent) 12%,var(--field));
  color:var(--accent-text);
  font-size:.9rem;
  font-weight:800;
  font-variant-numeric:tabular-nums;
}
</style>
