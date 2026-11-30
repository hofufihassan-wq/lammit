<script setup>
import { Gift } from '@lucide/vue'

defineProps({text:String,animate:Boolean})
</script>

<template>
  <div class="earned-reward" role="status">
    <span class="reward-orbit" :class="{'wheel-spin':animate}" aria-hidden="true">
      <span class="reward-wheel-face"><Gift :size="21"/></span>
    </span>
    <div><strong>مكافأة الدرجة الكاملة</strong><p>{{text || 'أحسنت! وصلت إلى ١٠٠٪'}}</p></div>
  </div>
</template>

<style scoped>
.earned-reward{display:flex;align-items:center;gap:.9rem;padding:.7rem .85rem;border-radius:13px;border:1px solid color-mix(in srgb,var(--accent) 31%,var(--border));background:color-mix(in srgb,var(--accent) 9%,var(--field));min-width:0}
.earned-reward strong,.earned-reward p{overflow-wrap:anywhere}
.earned-reward p{color:var(--muted);font-size:.88rem}
.reward-orbit{position:relative;display:grid;place-items:center;width:58px;height:58px;flex:none;isolation:isolate}
.reward-orbit::before{content:'';position:absolute;inset:0;border-radius:50%;background:conic-gradient(from -20deg,var(--accent),var(--good),var(--warn),var(--bad),var(--accent));z-index:-1}
.reward-orbit::after{content:'';position:absolute;inset:-3px 0 auto;margin:auto;width:10px;height:9px;clip-path:polygon(0 0,100% 0,50% 100%);background:var(--text)}
.reward-wheel-face{display:grid;place-items:center;width:41px;height:41px;border-radius:50%;background:var(--card);color:var(--accent-text)}
.wheel-spin::before{animation:reward-spin 1.65s cubic-bezier(.12,.58,.18,1) both}
@keyframes reward-spin {from {transform:rotate(-480deg) scale(.8)} to {transform:rotate(0) scale(1)}}
@media(prefers-reduced-motion:reduce){.wheel-spin::before{animation:none}}
</style>
