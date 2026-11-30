<script setup>
import { computed, useId } from 'vue'
import { Check, FolderOpen } from '@lucide/vue'
import LibraryIcon from './LibraryIcon.vue'
import { arabicNumber, mathLibraryId, mathOperations, tableNumbers } from './library-folders.js'
import { quizLibraryQuestions } from './quiz-selection.js'

const props=defineProps({
  libraries:{type:Array,required:true},
  form:{type:Object,required:true}
})
const groupId=useId()
const math=computed(()=>props.libraries.find(library=>library.id===mathLibraryId))
const mathSelected=computed(()=>Boolean(math.value && props.form.ids.includes(mathLibraryId)))
const operation=computed(()=>props.form.mathSelection?.operation || '')
const number=computed(()=>props.form.mathSelection?.number || null)
const libraryCounts=computed(()=>new Map(props.libraries.map(library=>[
  library.id,quizLibraryQuestions(library,props.form).length
])))
const otherAvailable=computed(()=>math.value && countMath('other')>0)
const operations=computed(()=>otherAvailable.value
  ? [...mathOperations,{id:'other',title:'أسئلة أخرى',symbol:'…'}]
  : mathOperations)

function countMath(operation,number) {
  return quizLibraryQuestions(math.value,{
    questionType:props.form.questionType,
    options:props.form.options,
    mathSelection:{operation,number}
  }).length
}
function selectOperation(value) { props.form.mathSelection={operation:value,number:null} }
function selectNumber(value) { props.form.mathSelection={operation:operation.value,number:value} }
</script>

<template>
  <div class="quiz-library-picker">
    <div class="library-options">
      <label v-for="library in libraries" :key="library.id" class="library-option">
        <input v-model="form.ids" :value="library.id" :aria-label="library.name" :disabled="!library.questions.length" type="checkbox" class="picker-input">
        <img v-if="library.image" :src="library.image" alt="" class="library-option-image">
        <LibraryIcon v-else :name="library.icon" :color="library.color" compact/>
        <span class="library-option-body">
          <strong>{{library.name}}</strong>
          <small>{{arabicNumber.format(libraryCounts.get(library.id))}} سؤالًا</small>
        </span>
        <span class="picked-icon" aria-hidden="true"><Check :size="15"/></span>
      </label>
    </div>

    <div v-if="mathSelected" class="math-picker">
      <fieldset>
        <legend><FolderOpen :size="17" aria-hidden="true"/> نطاق أسئلة الرياضيات</legend>
        <div class="math-operation-options">
          <label class="math-option">
            <input :name="groupId+'-operation'" type="radio" :checked="!operation" class="picker-input" @change="selectOperation('')">
            <span>كل العمليات</span>
          </label>
          <label v-for="item in operations" :key="item.id" class="math-option">
            <input :name="groupId+'-operation'" type="radio" :checked="operation===item.id" class="picker-input" @change="selectOperation(item.id)">
            <span><b aria-hidden="true">{{item.symbol}}</b> {{item.title}}</span>
          </label>
        </div>
      </fieldset>

      <fieldset v-if="operation && operation!=='other'">
        <legend>جدول الأعداد</legend>
        <div class="math-table-options">
          <label class="math-option all-tables">
            <input :name="groupId+'-table'" type="radio" :checked="!number" class="picker-input" @change="selectNumber(null)">
            <span>كل الجداول</span>
          </label>
          <label v-for="table in tableNumbers" :key="table" class="math-option">
            <input :name="groupId+'-table'" type="radio" :checked="number===table" :aria-label="'جدول '+arabicNumber.format(table)" class="picker-input" @change="selectNumber(table)">
            <span>{{arabicNumber.format(table)}}</span>
          </label>
        </div>
      </fieldset>
    </div>
  </div>
</template>

<style scoped>
.quiz-library-picker,.math-picker {display:grid;gap:.7rem;min-width:0}
.library-options {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr));gap:.5rem}
.library-option {
  position:relative;display:flex;align-items:center;gap:.62rem;min-height:4rem;padding:.55rem .65rem;
  border:1px solid var(--border);border-radius:13px;background:var(--field);cursor:pointer;
}
.library-option .picker-input,.math-option .picker-input {
  position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit;
}
.library-option:has(input:checked),.math-option:has(input:checked) {
  border-color:var(--accent);background:color-mix(in srgb,var(--accent) 13%,var(--field));
}
.library-option:has(input:focus-visible),.math-option:has(input:focus-visible) {outline:2px solid var(--accent);outline-offset:2px}
.library-option:has(input:disabled) {opacity:.65;cursor:not-allowed}
.library-option-image {width:2.4rem;height:2.4rem;object-fit:cover;border-radius:.7rem;flex:none}
.library-option-body {display:grid;gap:.16rem;min-width:0;flex:1}
.library-option-body strong {overflow-wrap:anywhere}
.library-option-body small {color:var(--muted);font-weight:500}
.picked-icon {display:grid;place-items:center;border:1px solid var(--border);border-radius:.4rem;width:1.3rem;height:1.3rem;flex:none}
.picked-icon svg {visibility:hidden}
.library-option:has(input:checked) .picked-icon {background:var(--accent);border-color:var(--accent);color:var(--primary-ink)}
.library-option:has(input:checked) .picked-icon svg {visibility:visible}
.math-picker fieldset {margin:0;padding:.55rem;border-color:var(--border)}
.math-picker legend {font-weight:800;padding-inline:.3rem;color:var(--accent-text)}
.math-picker legend svg {vertical-align:middle;margin-inline-end:.24rem}
.math-operation-options,.math-table-options {display:flex;flex-wrap:wrap;gap:.35rem}
.math-option {
  position:relative;display:grid;place-items:center;min-height:2.55rem;min-width:2.55rem;padding:.25rem .55rem;
  border:1px solid var(--border);border-radius:.55rem;background:var(--field);text-align:center;cursor:pointer;
}
.math-option:has(input:checked) {color:var(--accent-text)}
.math-operation-options .math-option {flex:1 1 6rem}
.math-option b {color:var(--accent-text)}
.all-tables {padding-inline:.6rem}
</style>
