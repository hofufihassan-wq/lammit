<script setup>
import { useId } from 'vue'
import { ListOrdered, Timer } from '@lucide/vue'

const props = defineProps({
  form:{type:Object,required:true},
  available:{type:Number,required:true}, hideTimer:Boolean
})
const headingId = useId()
const sliderId = useId()
const radioName = useId()
const counts = [
  {value:'all',label:'جميع الأسئلة'},
  ...[5,10,20,30,50].map(value=>({value,label:value+' سؤال'})),
  {value:'custom',label:'عدد مخصص'}
]
const secondsMax = 90
const countDisabled = value => typeof value==='number' ? value>props.available : value==='custom' && !props.available
</script>

<template>
  <section class="panel quiz-timing">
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

    <div v-if="!hideTimer" class="timing-group">
      <div class="timing-heading">
        <span class="icon-box"><Timer :size="20" aria-hidden="true"/></span>
        <div><h2>وقت كل سؤال</h2><p class="muted">اسحب لتحديد المهلة بالثواني.</p></div>
        <output class="timing-value" :for="sliderId">
          <template v-if="form.seconds"><bdi>{{form.seconds}}</bdi> ثانية</template>
          <template v-else>بدون مؤقت</template>
        </output>
      </div>
      <div class="timing-range">
        <input :id="sliderId" v-model.number="form.seconds" type="range" min="0" :max="secondsMax" step="1"
          :style="{'--timer-fill':100*(form.seconds || 0)/secondsMax+'%'}"
          aria-label="الوقت لكل سؤال بالثواني"
          :aria-valuetext="form.seconds ? form.seconds+' ثانية لكل سؤال' : 'بدون مؤقت'">
        <div class="timing-scale" aria-hidden="true"><span>0</span><span>30</span><span>60</span><span>90</span></div>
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
.timing-heading .muted {font-weight:500;font-size:.88rem}
.timing-counts {
  display:grid;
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
.timing-range {padding-inline:.15rem}
.timing-range input {
  --timer-track:linear-gradient(to left,var(--control-accent) 0 var(--timer-fill),color-mix(in srgb,var(--accent) 10%,var(--border)) var(--timer-fill) 100%);
  appearance:none;
  -webkit-appearance:none;
  display:block;
  width:100%;
  max-width:none;
  height:2rem;
  margin:0;
  padding:0;
  border:0;
  border-radius:.8rem;
  background:transparent;
  cursor:grab;
}
.timing-range input:active {cursor:grabbing}
.timing-range input::-webkit-slider-runnable-track {height:.55rem;border-radius:2rem;background:var(--timer-track)}
.timing-range input::-moz-range-track {height:.55rem;border-radius:2rem;background:var(--timer-track)}
.timing-range input::-webkit-slider-thumb {
  appearance:none;
  -webkit-appearance:none;
  width:1.27rem;
  height:1.27rem;
  margin-block-start:-.36rem;
  border:2px solid var(--card);
  border-radius:50%;
  background:var(--control-accent);
  box-shadow:0 0 0 1px var(--control-accent),0 2px 9px #0003;
  transition:transform .16s ease;
}
.timing-range input::-moz-range-thumb {
  width:1rem;
  height:1rem;
  border:2px solid var(--card);
  border-radius:50%;
  background:var(--control-accent);
  box-shadow:0 0 0 1px var(--control-accent),0 2px 9px #0003;
  transition:transform .16s ease;
}
.timing-range input:is(:hover,:focus-visible)::-webkit-slider-thumb {transform:scale(1.13)}
.timing-range input:is(:hover,:focus-visible)::-moz-range-thumb {transform:scale(1.13)}
.timing-scale {display:flex;justify-content:space-between;color:var(--muted);font-size:.8rem;margin-inline:.45rem}
</style>
