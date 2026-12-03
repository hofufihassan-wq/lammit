<script setup>
defineProps({kind:String,disabled:Boolean,incomplete:Boolean})
defineEmits(['key','next'])
</script>

<template>
  <div class="number-pad" role="group" aria-label="لوحة الأرقام">
    <div class="number-pad-grid" dir="ltr">
      <button v-for="digit in '789456123'" :key="digit" type="button" :disabled="disabled" @pointerdown.prevent @click="$emit('key',digit)">{{digit}}</button>
      <button type="button" :disabled="disabled" aria-label="إشارة سالبة" @pointerdown.prevent @click="$emit('key','-')">−</button>
      <button type="button" :disabled="disabled" @pointerdown.prevent @click="$emit('key','0')">0</button>
      <button type="button" :disabled="disabled" aria-label="حذف آخر رقم" @pointerdown.prevent @click="$emit('key','delete')">⌫</button>
    </div>
    <div class="number-pad-actions">
      <button v-if="kind!=='integer'" type="button" :disabled="disabled" aria-label="فاصلة عشرية" @pointerdown.prevent @click="$emit('key','.')">.</button>
      <button v-if="kind==='fraction'" type="button" :disabled="disabled" aria-label="شرطة الكسر" @pointerdown.prevent @click="$emit('key','/')">/</button>
      <button type="button" :disabled="disabled" @pointerdown.prevent @click="$emit('key','clear')">مسح</button>
      <button type="button" class="primary" :disabled="disabled || incomplete" @pointerdown.prevent @click="$emit('next')">اعتماد</button>
    </div>
  </div>
</template>

<style scoped>
.number-pad {display:grid;gap:.5rem;inline-size:min(100%,32rem);justify-self:center;max-width:100%}
.number-pad-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.number-pad-grid button {min-height:clamp(48px,7vw,66px);padding:.2rem;color:var(--text);font-size:clamp(1.25rem,3.5vw,1.8rem);font-variant-numeric:tabular-nums}
.number-pad-actions {display:flex;gap:.4rem;flex-wrap:wrap}
.number-pad-actions button {flex:1 1 auto;min-height:44px;padding:.25rem .55rem}
</style>
