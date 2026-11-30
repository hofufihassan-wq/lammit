<script setup>
defineProps({ label:String, description:String, disabled:Boolean })
const checked = defineModel({ type:Boolean })
</script>

<template>
  <label class="setting-switch" :class="{ 'setting-switch-disabled':disabled }">
    <span class="setting-switch-copy">
      <strong>{{ label }}</strong>
      <small v-if="description" class="muted">{{ description }}</small>
    </span>
    <input v-model="checked" type="checkbox" :aria-label="label" :disabled="disabled">
    <span class="setting-switch-track" aria-hidden="true"></span>
  </label>
</template>

<style scoped>
.setting-switch {
  display:grid;
  grid-template-columns:minmax(0,1fr) auto;
  align-items:center;
  gap:.65rem;
  position:relative;
  min-height:3.18rem;
  padding:.65rem .7rem;
  border:1px solid transparent;
  border-radius:12px;
  cursor:pointer;
}
.setting-switch:hover {background:color-mix(in srgb,var(--accent) 6%,var(--field));border-color:var(--border)}
.setting-switch-copy {display:grid;gap:.18rem;overflow-wrap:anywhere}
.setting-switch-copy strong {font-size:.94rem;line-height:1.3}
.setting-switch-copy small {font-size:.77rem;font-weight:500;line-height:1.4}
.setting-switch input {
  position:absolute;
  z-index:1;
  inset-inline-end:.7rem;
  width:2.48rem;
  height:1.55rem;
  opacity:0;
  margin:0;
  cursor:inherit;
}
.setting-switch-track {
  position:relative;
  width:2.48rem;
  height:1.42rem;
  border-radius:2rem;
  border:1px solid color-mix(in srgb,var(--muted) 50%,var(--border));
  background:var(--field);
  transition:background .16s,border-color .16s;
  pointer-events:none;
}
.setting-switch-track::before {
  content:'';
  position:absolute;
  inset-block-start:.17rem;
  inset-inline-start:.19rem;
  width:.92rem;
  height:.92rem;
  border-radius:50%;
  background:var(--muted);
  transition:transform .16s,background .16s;
}
.setting-switch input:checked + .setting-switch-track {
  background:var(--control-accent);
  border-color:var(--control-accent);
}
.setting-switch input:checked + .setting-switch-track::before {background:var(--primary-ink);transform:translateX(-1.04rem)}
.setting-switch input:focus-visible + .setting-switch-track {outline:2px solid var(--control-accent);outline-offset:3px}
.setting-switch-disabled {opacity:.55;cursor:not-allowed}
</style>
