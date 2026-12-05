<script setup>
defineProps({kind:String,disabled:Boolean})
defineEmits(['key'])
</script>

<template>
  <div class="number-pad" role="group" aria-label="لوحة الأرقام">
    <div class="number-pad-grid" dir="ltr">
      <button v-for="digit in '123456789'" :key="digit" type="button" :disabled="disabled" @pointerdown.prevent @click="$emit('key',digit)">{{digit}}</button>
      <button class="key-zero" type="button" :disabled="disabled" @pointerdown.prevent @click="$emit('key','0')">0</button>
      <button class="key-delete" type="button" :disabled="disabled" aria-label="حذف آخر رقم" @pointerdown.prevent @click="$emit('key','delete')">⌫</button>
    </div>
    <div v-if="kind!=='integer'" class="number-pad-actions">
      <button type="button" :disabled="disabled" aria-label="فاصلة عشرية" @pointerdown.prevent @click="$emit('key','.')">.</button>
      <button v-if="kind==='fraction'" type="button" :disabled="disabled" aria-label="شرطة الكسر" @pointerdown.prevent @click="$emit('key','/')">/</button>
    </div>
  </div>
</template>

<style scoped>
.number-pad {display:grid;gap:.5rem;inline-size:min(100%,34rem);justify-self:center;max-width:100%}
.number-pad-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.number-pad button {border:0;border-radius:.75rem;background:color-mix(in srgb,var(--accent) 8%,var(--field));touch-action:manipulation}
.number-pad button:active:not(:disabled) {background:color-mix(in srgb,var(--accent) 24%,var(--field));transform:scale(.96)}
.number-pad-grid button {min-height:clamp(48px,8vw,72px);padding:.2rem;color:var(--text);font-family:system-ui,sans-serif;font-size:clamp(1.55rem,4vw,2rem);font-variant-numeric:tabular-nums;text-decoration:none}
.number-pad-grid .key-zero {grid-column:span 2}
.number-pad-grid .key-delete {font-size:1.25rem}
.number-pad-actions {display:flex;gap:.4rem;flex-wrap:wrap}
.number-pad-actions button {flex:1 1 auto;min-height:44px;padding:.25rem .55rem}
</style>
