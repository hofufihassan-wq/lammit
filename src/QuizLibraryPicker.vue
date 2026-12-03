<script setup>
import { computed } from 'vue'
import { Check, FolderOpen } from '@lucide/vue'
import LibraryIcon from './LibraryIcon.vue'
import { arabicNumber, mathLibraryId, mathOperations, questionFolder, tableNumbers } from './library-folders.js'
import { filterQuestionsByType, mathTables, quizLibraryQuestions } from './quiz-selection.js'

const props=defineProps({
  libraries:{type:Array,required:true},
  form:{type:Object,required:true}
})
const math=computed(()=>props.libraries.find(library=>library.id===mathLibraryId))
const mathSelected=computed(()=>Boolean(math.value && props.form.ids.includes(mathLibraryId)))
const tables=computed(()=>mathTables(props.form.mathSelection))
const allOperations=computed(()=>!Object.keys(tables.value).length)
const operations=computed(()=>math.value?.questions.some(question=>!questionFolder(question)) || includesOperation('other')
  ? [...mathOperations,{id:'other',title:'أسئلة أخرى',symbol:'…'}]
  : mathOperations)
const libraryCounts=computed(()=>new Map(props.libraries.map(library=>[
  library.id,quizLibraryQuestions(library,props.form).length
])))
const mathCounts=computed(()=>{
  const counts=new Map()
  const questions=math.value?.questions || []
  const type=props.form.questionType ?? props.form.options?.questionType
  const available=new Set(filterQuestionsByType(questions,type,mathLibraryId).map(question=>question.sourceId || question.id))
  for (const question of questions) {
    if (!available.has(question.id)) continue
    const folder=questionFolder(question)
    const operation=folder?.operation || 'other'
    const count=counts.get(operation) || {total:0,tables:{}}
    count.total++
    if (folder) count.tables[folder.number]=(count.tables[folder.number] || 0)+1
    counts.set(operation,count)
  }
  return counts
})

const includesOperation=operation=>Object.hasOwn(tables.value,operation)
function countOperation(operation) {
  const count=mathCounts.value.get(operation)
  if (!count) return 0
  const selected=tables.value[operation]
  return selected?.length ? selected.reduce((total,table)=>total+(count.tables[table] || 0),0) : count.total
}
function updateTables(value) { props.form.mathSelection={tablesByOperation:value} }
function toggleOperation(operation,checked) {
  const next={...tables.value}
  if (checked) next[operation]=[]
  else delete next[operation]
  updateTables(next)
}
function toggleTable(operation,table,checked) {
  const current=tables.value[operation]
  const selected=checked ? [...current,table] : current.filter(number=>number!==table)
  updateTables({...tables.value,[operation]:selected})
}
function clearTables(operation) { updateTables({...tables.value,[operation]:[]}) }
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

    <fieldset v-if="mathSelected" class="math-picker">
      <legend><FolderOpen :size="17" aria-hidden="true"/> نطاق أسئلة الرياضيات</legend>
      <div class="math-picker-actions">
        <p class="muted">{{allOperations ? 'كل العمليات مشمولة. حدّد عمليات لاختيار جداول معيّنة.' : 'يمكنك اختيار أكثر من عملية وجدول.'}}</p>
        <button type="button" :aria-pressed="allOperations" class="math-option" @click="updateTables({})">كل العمليات</button>
      </div>
      <div v-for="item in operations" :key="item.id" class="math-operation">
        <label class="operation-label">
          <input type="checkbox" :aria-label="item.title" :checked="includesOperation(item.id)" @change="toggleOperation(item.id,$event.target.checked)">
          <b aria-hidden="true">{{item.symbol}}</b>
          <strong>{{item.title}}</strong>
          <small>{{arabicNumber.format(countOperation(item.id))}} سؤالًا</small>
        </label>
        <fieldset v-if="includesOperation(item.id) && item.id!=='other'" class="table-picker">
          <legend>جداول {{item.title.replace(/^جدول /,'')}}</legend>
          <div class="math-table-options">
            <button type="button" :aria-pressed="!tables[item.id].length" class="math-option all-tables" @click="clearTables(item.id)">كل الجداول</button>
            <label v-for="table in tableNumbers" :key="table" class="math-option">
              <input :checked="tables[item.id].includes(table)" :aria-label="'جدول '+arabicNumber.format(table)" type="checkbox" class="picker-input"
                @change="toggleTable(item.id,table,$event.target.checked)">
              <span>{{arabicNumber.format(table)}}</span>
            </label>
          </div>
        </fieldset>
      </div>
    </fieldset>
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
  border-color:var(--control-accent);background:color-mix(in srgb,var(--accent) 13%,var(--field));
}
.library-option:has(input:focus-visible),.math-option:has(input:focus-visible) {outline:2px solid var(--control-accent);outline-offset:2px}
.library-option:has(input:disabled) {opacity:.65;cursor:not-allowed}
.library-option-image {width:2.4rem;height:2.4rem;object-fit:cover;border-radius:.7rem;flex:none}
.library-option-body {display:grid;gap:.16rem;min-width:0;flex:1}
.library-option-body strong {overflow-wrap:anywhere}
.library-option-body small {color:var(--muted);font-weight:500}
.picked-icon {display:grid;place-items:center;border:1px solid var(--border);border-radius:.4rem;width:1.3rem;height:1.3rem;flex:none}
.picked-icon svg {visibility:hidden}
.library-option:has(input:checked) .picked-icon {background:var(--control-accent);border-color:var(--control-accent);color:var(--primary-ink)}
.library-option:has(input:checked) .picked-icon svg {visibility:visible}
.math-picker,.table-picker {margin:0;padding:.55rem;border-color:var(--border)}
.math-picker legend {font-weight:800;padding-inline:.3rem;color:var(--accent-text)}
.math-picker legend svg {vertical-align:middle;margin-inline-end:.24rem}
.math-picker-actions {display:flex;align-items:center;justify-content:space-between;gap:.4rem;flex-wrap:wrap}
.math-picker-actions p {font-size:.84rem}
.math-operation {padding:.3rem;background:var(--field);border:1px solid var(--border);border-radius:10px}
.operation-label {display:flex;align-items:center;gap:.38rem;cursor:pointer;min-height:2.75rem;padding-inline:.22rem}
.operation-label b {color:var(--accent-text);min-width:1rem;text-align:center}
.operation-label small {margin-inline-start:auto;color:var(--muted);font-weight:500;white-space:nowrap}
.table-picker {margin-block:.1rem .35rem}
.table-picker legend {font-size:.875rem}
.math-table-options {display:flex;flex-wrap:wrap;gap:.35rem}
.math-option {
  position:relative;display:grid;place-items:center;min-height:2.55rem;min-width:2.55rem;padding:.25rem .55rem;
  border:1px solid var(--border);border-radius:.55rem;background:var(--field);text-align:center;cursor:pointer;
}
.math-option:has(input:checked),.math-option[aria-pressed="true"] {
  color:var(--accent-text);border-color:var(--control-accent);background:color-mix(in srgb,var(--accent) 13%,var(--field));
}
.all-tables {padding-inline:.6rem}
</style>
