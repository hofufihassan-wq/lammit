<script setup>
defineProps({kind:String,disabled:Boolean})
defineEmits(['key','next'])
</script>

<template>
  <div class="number-pad" role="group" aria-label="لوحة الأرقام" dir="ltr">
    <button v-for="digit in '1234567890'" :key="digit" type="button" :disabled="disabled" @click="$emit('key',digit)">{{digit}}</button>
    <button type="button" :disabled="disabled" aria-label="إشارة سالبة" @click="$emit('key','-')">−</button>
    <button type="button" :class="{unavailable:kind==='integer'}" :disabled="disabled || kind==='integer'" aria-label="فاصلة عشرية" @click="$emit('key','.')">.</button>
    <button type="button" :class="{unavailable:kind!=='fraction'}" :disabled="disabled || kind!=='fraction'" aria-label="شرطة الكسر" @click="$emit('key','/')">/</button>
    <button type="button" :disabled="disabled" aria-label="حذف آخر رقم" @click="$emit('key','delete')">⌫</button>
    <button type="button" :disabled="disabled" @click="$emit('key','clear')">مسح</button>
    <button type="button" class="primary" :disabled="disabled" @click="$emit('next')">اعتماد</button>
  </div>
</template>

<style scoped>
.number-pad {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.45rem;inline-size:min(100%,26rem);justify-self:center}
.number-pad button {min-height:46px;padding:.3rem;font-size:1rem}
.number-pad .unavailable {visibility:hidden}
</style>
