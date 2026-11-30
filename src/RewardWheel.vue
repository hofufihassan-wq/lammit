<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Gift, RotateCw } from '@lucide/vue'
import { arabicNumber } from './library-folders'

const props = defineProps({config:Object,winner:Number,animate:Boolean,saving:Boolean})
const emit = defineEmits(['spin'])
const disc = ref(null)
const spinning = ref(false)
let animation

const prizes = computed(() => [
  {name:props.config.first || 'المكافأة الأولى',chance:props.config.chance,middle:props.config.chance*1.8},
  {name:props.config.second || 'المكافأة الثانية',chance:100-props.config.chance,middle:(100+props.config.chance)*1.8}
])
const winningPrize = computed(() => prizes.value[props.winner])
const angle = computed(() => winningPrize.value ? 360-winningPrize.value.middle : 0)
const revealed = computed(() => winningPrize.value && !spinning.value)
const percent = chance => arabicNumber.format(chance)+'٪'

watch(() => props.winner, (_winner,previous) => {
  if (!winningPrize.value || previous!=null || !props.animate || !disc.value?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  spinning.value=true
  animation=disc.value.animate([
    {transform:'rotate(0deg)'},
    {transform:`rotate(${5*360+angle.value}deg)`}
  ],{duration:2700,easing:'cubic-bezier(.18,.74,.18,1)'})
  animation.finished.then(endSpin,endSpin)
})
function endSpin() {
  spinning.value=false
  animation=undefined
}
onBeforeUnmount(() => animation?.cancel())
</script>

<template>
  <section class="panel reward-wheel" aria-labelledby="reward-wheel-heading">
    <header class="reward-heading">
      <span class="icon-box" aria-hidden="true"><Gift :size="21"/></span>
      <h2 id="reward-wheel-heading">عجلة المكافأة</h2>
    </header>
    <div class="reward-wheel-layout">
      <div class="reward-wheel-stage" aria-hidden="true">
        <div ref="disc" class="reward-wheel-disc" :style="{'--split':config.chance+'%','--stop':angle+'deg'}">
          <template v-for="(prize,index) in prizes" :key="index">
            <span v-if="prize.chance>=8" class="reward-wheel-number" :style="{'--middle':prize.middle+'deg'}">{{arabicNumber.format(index+1)}}</span>
          </template>
        </div>
        <span class="reward-wheel-pointer"></span>
        <span class="reward-wheel-hub"><Gift :size="23"/></span>
      </div>
      <div class="reward-wheel-controls">
        <ul class="reward-wheel-prizes" aria-label="المكافآت ونسب الحظ">
          <li v-for="(prize,index) in prizes" :key="index" class="reward-wheel-prize" :class="{won:revealed && winner===index}">
            <span class="reward-wheel-key" aria-hidden="true">{{arabicNumber.format(index+1)}}</span>
            <span dir="auto">{{prize.name}}</span>
            <bdi class="reward-wheel-chance">{{percent(prize.chance)}}</bdi>
          </li>
        </ul>
        <button v-if="!revealed" type="button" class="primary reward-wheel-spin" :disabled="spinning || saving" @click="emit('spin')">
          <RotateCw :size="18" aria-hidden="true"/> لف العجلة
        </button>
        <p class="reward-wheel-status" :class="{'sr-only':!revealed && !spinning && !saving}" role="status">
          <template v-if="revealed">فزت بـ <bdi>{{winningPrize.name}}</bdi> <bdi class="reward-wheel-chance">({{percent(winningPrize.chance)}})</bdi></template>
          <template v-else-if="spinning || saving">جارٍ لف العجلة…</template>
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.reward-wheel {--wheel-first:var(--control-accent);--wheel-second:var(--good);display:grid;gap:1rem}
.reward-heading {display:flex;align-items:center;gap:.65rem}
.reward-wheel-layout {display:grid;grid-template-columns:minmax(0,14rem) minmax(0,25rem);align-items:center;justify-content:center;gap:clamp(1rem,4vw,2rem)}
.reward-wheel-stage {position:relative;inline-size:min(100%,12.5rem);aspect-ratio:1;margin:.35rem auto 0;direction:ltr}
.reward-wheel-disc {
  position:absolute;inset:0;border-radius:50%;border:.38rem solid var(--field);
  background:conic-gradient(var(--wheel-first) 0 var(--split),var(--wheel-second) var(--split) 100%);
  box-shadow:0 0 0 1px var(--border),0 .5rem 1.2rem #0003;
  transform:rotate(var(--stop));
}
.reward-wheel-number,.reward-wheel-hub,.reward-wheel-key {display:grid;place-items:center;border-radius:50%;font-weight:800}
.reward-wheel-number {
  position:absolute;top:50%;left:50%;width:1.68rem;height:1.68rem;background:var(--card);color:var(--text);
  transform:translate(-50%,-50%) rotate(var(--middle)) translateY(-3.9rem) rotate(calc(0deg - var(--middle) - var(--stop)));
}
.reward-wheel-pointer {
  position:absolute;inset:-.38rem 0 auto;width:1.15rem;height:1.25rem;margin:auto;
  background:var(--text);clip-path:polygon(0 0,100% 0,50% 100%);
}
.reward-wheel-hub {
  position:absolute;inset:0;margin:auto;width:3.55rem;height:3.55rem;background:var(--card);color:var(--accent-text);
  border:.18rem solid var(--field);box-shadow:0 .25rem .8rem #0004;
}
.reward-wheel-controls,.reward-wheel-prizes {display:grid;gap:.65rem}
.reward-wheel-prizes {list-style:none;padding:0;margin:0}
.reward-wheel-prize {
  display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.48rem;padding:.55rem .7rem;
  border:1px solid var(--border);border-radius:11px;background:var(--field);font-weight:700;overflow-wrap:anywhere;
}
.reward-wheel-key {width:1.65rem;height:1.65rem;border:2px solid var(--wheel-first);font-size:.9rem}
.reward-wheel-prize:nth-child(2) .reward-wheel-key {border-color:var(--wheel-second)}
.reward-wheel-prize.won {border-color:var(--good);background:color-mix(in srgb,var(--good) 10%,var(--field))}
.reward-wheel-chance {color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.reward-wheel-spin {justify-self:start}
.reward-wheel-status {color:var(--accent-text);font-weight:800}
@media (max-width:620px) {
  .reward-wheel-layout {grid-template-columns:minmax(0,1fr)}
  .reward-wheel-spin {justify-self:stretch}
}
@media print {.reward-wheel-spin {display:none}}
</style>
