<script setup>
import { ArrowLeft, FolderClosed, FolderOpen } from '@lucide/vue'
import { arabicNumber, inMathFolder, mathOperations, tableNumbers } from './library-folders'

const props=defineProps({questions:Array,operation:String})
defineEmits(['open-operation','open-number'])
const count=(operation,number)=>arabicNumber.format(props.questions.filter(q=>inMathFolder(q,operation,number)).length)
</script>

<template>
  <div class="folders-grid" v-if="!operation">
    <button v-for="item in mathOperations" :key="item.id" class="math-folder panel" type="button" @click="$emit('open-operation',item.id)">
      <span class="folder-icon"><FolderClosed :size="26"/><b aria-hidden="true">{{item.symbol}}</b></span>
      <span class="folder-label"><strong>{{item.title}}</strong><small>{{count(item.id)}} سؤالًا · ١ إلى ١٠</small></span>
      <ArrowLeft class="folder-arrow" :size="18"/>
    </button>
    <button v-if="questions.some(q=>inMathFolder(q,'other'))" class="math-folder panel" type="button" @click="$emit('open-operation','other')">
      <span class="folder-icon"><FolderClosed :size="26"/></span>
      <span class="folder-label"><strong>أسئلة أخرى</strong><small>{{count('other')}} سؤالًا</small></span>
      <ArrowLeft class="folder-arrow" :size="18"/>
    </button>
  </div>
  <div v-else class="folders-grid numbers-grid">
    <button v-for="number in tableNumbers" :key="number" class="math-folder panel" type="button" @click="$emit('open-number',number)">
      <span class="folder-icon"><FolderOpen :size="23"/></span>
      <span class="folder-label"><strong>جدول {{arabicNumber.format(number)}}</strong><small>{{count(operation,number)}} سؤالًا</small></span>
      <ArrowLeft class="folder-arrow" :size="16"/>
    </button>
  </div>
</template>

<style scoped>
.folders-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.85rem}
.numbers-grid {grid-template-columns:repeat(4,minmax(0,1fr))}
.math-folder {justify-content:start;text-align:start;gap:.75rem;min-height:93px}
.folder-icon {display:grid;position:relative;place-items:center;flex:none;width:3rem;height:3rem;border-radius:.9rem;background:color-mix(in srgb,var(--accent) 14%,var(--field));color:var(--accent-text)}
.folder-icon b {position:absolute;inset:auto -.22rem -.16rem auto;display:grid;place-items:center;width:1.2rem;height:1.2rem;border-radius:.4rem;background:var(--control-accent);color:var(--primary-ink);line-height:1}
.folder-label {display:grid;min-width:0;gap:.28rem;flex:1}
.folder-label small {font-weight:500;color:var(--muted)}
.folder-arrow {color:var(--accent-text);transition:transform .18s ease}
.math-folder:hover .folder-arrow {transform:translateX(-3px)}
@media(min-width:1180px){.numbers-grid {grid-template-columns:repeat(5,minmax(0,1fr))}}
@media(max-width:900px){.numbers-grid {grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:680px){.folders-grid {grid-template-columns:repeat(2,minmax(0,1fr))}.math-folder {min-height:74px;padding:.65rem;gap:.5rem}.folder-icon {width:2.35rem;height:2.35rem}}
@media(max-width:360px){.folders-grid:not(.numbers-grid){grid-template-columns:1fr}.numbers-grid .folder-arrow{display:none}}
</style>
