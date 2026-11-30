<script setup>
import { computed, ref } from 'vue'
import { ArrowDown, ArrowUp, Copy, GripVertical, Pencil, Trash2 } from '@lucide/vue'
import { correctAnswer, labels } from './model'

const props = defineProps({
  rows:{type:Array,required:true},
  total:{type:Number,default:null},
  selectable:{type:Boolean,default:true},
  reorderable:{type:Boolean,default:true}
})
const emit = defineEmits(['edit','duplicate','remove','reorder'])
const selected = defineModel('selected',{type:Array,default:()=>[]})
const dragged = ref('')
const lastIndex = computed(() => props.total === null
  ? props.rows.reduce((last,{i}) => Math.max(last,i),-1)
  : props.total-1)

function dragStart(event,id) {
  dragged.value=id
  event.dataTransfer.effectAllowed='move'
  event.dataTransfer.setData('text/plain',id)
}
function dragOver(event) {
  if (!dragged.value) return
  event.preventDefault()
  event.dataTransfer.dropEffect='move'
}
function drop(event,index) {
  if (!dragged.value) return
  event.preventDefault()
  emit('reorder',dragged.value,index)
  dragged.value=''
}
</script>

<template>
  <div class="question-table-wrap">
    <table class="question-table" role="table">
      <caption class="sr-only">جدول أسئلة المكتبة</caption>
      <thead class="table-head" role="rowgroup">
        <tr role="row">
          <th class="sequence-col" scope="col" role="columnheader">الرقم</th>
          <th scope="col" role="columnheader">السؤال</th>
          <th class="answer-col" scope="col" role="columnheader">الإجابة الصحيحة</th>
          <th class="metadata-col" scope="col" role="columnheader">النوع والدرجة</th>
          <th class="controls-col" scope="col" role="columnheader">الإجراءات</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <tr v-for="{q,i} in rows" :key="q.id" class="question-row" role="row" @dragover="dragOver" @drop="drop($event,i)">
          <td class="sequence-cell" role="cell">
            <div class="sequence">
              <span v-if="reorderable" class="drag table-drag" draggable="true" title="اسحب لترتيب السؤال" aria-hidden="true"
                @dragstart="dragStart($event,q.id)" @dragend="dragged=''"><GripVertical :size="16"/></span>
              <input v-if="selectable" v-model="selected" type="checkbox" :aria-label="'تحديد سؤال '+(i+1)" :value="q.id">
              <bdi class="question-number">{{i+1}}</bdi>
            </div>
          </td>
          <th class="prompt-cell" scope="row" role="rowheader">{{q.text}}</th>
          <td class="answer-cell" role="cell">
            <span class="mobile-field-label">الإجابة الصحيحة</span>
            <span>{{q.manual ? 'تصحيح يدوي' : correctAnswer(q) || '—'}}</span>
          </td>
          <td class="metadata-cell" role="cell">
            <span class="type-pill">{{labels[q.type]}}</span>
            <span class="muted">{{q.points}} درجة</span>
          </td>
          <td class="controls-cell" role="cell">
            <div class="question-table-controls">
              <button v-if="reorderable" type="button" aria-label="تحريك للأعلى" title="تحريك للأعلى" :disabled="!i" @click="emit('reorder',q.id,i-1)"><ArrowUp :size="16" aria-hidden="true"/></button>
              <button v-if="reorderable" type="button" aria-label="تحريك للأسفل" title="تحريك للأسفل" :disabled="i>=lastIndex" @click="emit('reorder',q.id,i+1)"><ArrowDown :size="16" aria-hidden="true"/></button>
              <button type="button" aria-label="تعديل السؤال" title="تعديل السؤال" @click="emit('edit',q)"><Pencil :size="16" aria-hidden="true"/></button>
              <button type="button" aria-label="نسخ السؤال" title="نسخ السؤال" @click="emit('duplicate',q,i)"><Copy :size="16" aria-hidden="true"/></button>
              <button type="button" aria-label="حذف السؤال" title="حذف السؤال" @click="emit('remove',q.id)"><Trash2 :size="16" aria-hidden="true"/></button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.question-table-wrap {
  min-width:0;
  border:1px solid var(--border);
  border-radius:17px;
  background:var(--card);
  overflow:hidden;
}
.question-table {width:100%;table-layout:fixed;border-collapse:collapse;text-align:start}
.question-table th,.question-table td {padding:.74rem .85rem;text-align:start;overflow-wrap:anywhere}
.table-head {background:var(--field);color:var(--muted);font-size:.875rem}
.table-head th {font-weight:700}
.sequence-col {width:6.25rem}
.answer-col {width:19%}
.metadata-col {width:8.75rem}
.controls-col {width:13.5rem}
.question-row {border-block-start:1px solid var(--border)}
.question-row:nth-child(even) {background:color-mix(in srgb,var(--field) 28%,var(--card))}
.sequence {display:flex;align-items:center;gap:.25rem}
.sequence input {margin:0}
.table-drag {display:grid;place-items:center}
.question-number {min-width:1.65rem;text-align:center;font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums}
.prompt-cell {font-weight:800;line-height:1.5}
.answer-cell {font-weight:700}
.metadata-cell {font-size:.8rem}
.metadata-cell > span {display:block}
.type-pill {color:var(--accent-text);line-height:1.35}
.mobile-field-label {display:none}
.question-table-controls {display:flex;align-items:center;gap:.25rem;flex-wrap:wrap}
.question-table-controls button {padding:.45rem;min-width:35px;min-height:36px}

@media (max-width:800px) {
  .question-table,.question-table tbody {display:block}
  .table-head {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .question-table th,.question-table td {padding:0;min-width:0}
  .question-row {
    display:grid;
    grid-template-columns:2.2rem minmax(0,1fr);
    gap:.3rem .65rem;
    padding:.85rem;
    align-items:start;
  }
  .question-row:first-child {border-block-start:0}
  .sequence-cell {grid-row:1 / span 4}
  .sequence {flex-direction:column-reverse;gap:.4rem}
  .table-drag {display:none}
  .mobile-field-label {display:inline;font-size:.78rem;font-weight:500;color:var(--muted);margin-inline-end:.45rem}
  .answer-cell {font-size:.9rem}
  .metadata-cell > span {display:inline}
  .metadata-cell > span + span {margin-inline-start:.6rem}
  .controls-cell {margin-block-start:.25rem}
  .question-table-controls button {width:40px;min-height:40px}
}
</style>
