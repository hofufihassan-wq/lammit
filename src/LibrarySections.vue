<script setup>
import { computed, ref, watch } from 'vue'
import { copy, id } from './model'
import { librarySections, questionSection, sectionIds, sectionTrail } from './sections'

const props=defineProps({library:Object,questions:Array,pick:Boolean})
const emit=defineEmits(['change','start','edit','add'])
const selection=defineModel({type:Array})
const position=ref('')
const name=ref('')
const destination=ref('')
const chosen=ref([])
const questionDestination=ref('')
const sections=computed(()=>librarySections(props.library))
const questions=computed(()=>props.questions ?? props.library.questions)
const trail=computed(()=>sectionTrail(sections.value,position.value))
const current=computed(()=>trail.value.at(-1))
const children=computed(()=>sections.value.filter(section=>section.parentId===position.value))
const local=computed(()=>questions.value.filter(q=>questionSection(props.library,q)===position.value))
const selected=computed(()=>new Set(selection.value ?? questions.value.map(q=>q.id)))
const trash=computed(()=>props.library.sectionTrash || [])
const blocked=computed(()=>sectionIds(sections.value,position.value))
const moveTargets=computed(()=>sections.value.filter(section=>!current.value || !blocked.value.has(section.id)))
watch(position,()=>{ name.value=current.value?.name || ''; destination.value=current.value?.parentId || '';chosen.value=[] },{flush:'sync'})
const update=patch=>emit('change',patch)
function branchQuestions(root) {
  const ids=sectionIds(sections.value,root)
  return questions.value.filter(q=>ids.has(questionSection(props.library,q)))
}
function countSelected(items) { return items.filter(q=>selected.value.has(q.id)).length }
function toggle(items,checked) {
  const keys=new Set(selected.value)
  for (const item of items) { if (checked) keys.add(item.id);else keys.delete(item.id) }
  selection.value=[...keys]
}
function addSection(event) {
  const label=new FormData(event.currentTarget).get('sectionName').trim()
  if (!label) return
  const newSection={id:id(),parentId:position.value,name:label}
  update({sections:[...sections.value,newSection]})
  event.currentTarget.reset()
}
function saveSection() {
  if (!current.value || !name.value.trim() || blocked.value.has(destination.value)) return
  update({sections:sections.value.map(section=>section.id===position.value ?
    {...section,name:name.value.trim(),parentId:destination.value} : section)})
}
function moveQuestions() {
  const keys=new Set(chosen.value)
  update({questions:questions.value.map(q=>keys.has(q.id) ? {...q,sectionId:questionDestination.value} : q)})
  chosen.value=[]
}
function cloneSection() {
  const members=sections.value.filter(section=>blocked.value.has(section.id))
  const keys=new Map(members.map(section=>[section.id,id()]))
  const clones=members.map(section=>({
    ...section,id:keys.get(section.id),
    name:section.id===position.value ? (section.name+' · نسخة').slice(0,100) : section.name,
    parentId:keys.get(section.parentId) || section.parentId
  }))
  update({sections:[...sections.value,...clones],questions:[...questions.value,...branchQuestions(position.value)
    .map(q=>({...copy(q),id:id(),sectionId:keys.get(questionSection(props.library,q))}))]})
}
function deleteSection() {
  if (!confirm('نقل القسم والأسئلة التابعة له إلى سلة المحذوفات؟')) return
  const entry={id:id(),name:current.value.name,sections:sections.value.filter(section=>blocked.value.has(section.id)),questions:branchQuestions(position.value)}
  const removed=new Set(entry.questions.map(q=>q.id))
  const patch={sections:sections.value.filter(section=>!blocked.value.has(section.id)),questions:questions.value.filter(q=>!removed.has(q.id)),sectionTrash:[...trash.value,entry]}
  position.value=current.value.parentId
  update(patch)
}
function restoreSection(entry) {
  const present=new Set([...sections.value,...entry.sections].map(section=>section.id))
  const restored=entry.sections.map(section=>({...section,parentId:present.has(section.parentId) ? section.parentId : ''}))
  update({sections:[...sections.value,...restored],questions:[...questions.value,...entry.questions],sectionTrash:trash.value.filter(item=>item.id!==entry.id)})
}
</script>

<template>
  <div class="stack">
    <nav class="folder-path row wrap" aria-label="مسار الأقسام">
      <button type="button" class="text-button" @click="position=''">{{library.name}}</button>
      <button v-for="section in trail" :key="section.id" type="button" class="text-button" :aria-label="section.name" @click="position=section.id">{{section.name}}</button>
    </nav>
    <label v-if="pick" class="check">
      <input type="checkbox" :checked="questions.length>0 && countSelected(questions)===questions.length"
        :indeterminate.prop="countSelected(questions)>0 && countSelected(questions)<questions.length"
        @change="toggle(questions,$event.target.checked)">
      جميع أسئلة المكتبة · {{countSelected(questions)}} من {{questions.length}}
    </label>
    <form v-if="!pick" class="row wrap" @submit.prevent="addSection">
      <label class="grow">اسم القسم الجديد<input name="sectionName" maxlength="100" required></label>
      <button type="submit">إنشاء قسم</button>
    </form>
    <div v-if="!pick && current" class="row wrap">
      <label class="grow">اسم القسم<input v-model="name" maxlength="100"></label>
      <label>القسم الأب<select v-model="destination"><option value="">جذر المكتبة</option><option v-for="section in moveTargets" :key="section.id" :value="section.id">{{sectionTrail(sections,section.id).map(item=>item.name).join(' / ')}}</option></select></label>
      <button type="button" @click="saveSection">حفظ القسم</button>
      <button type="button" @click="cloneSection">نسخ القسم</button>
      <button type="button" @click="deleteSection">حذف القسم</button>
    </div>
    <div class="section-tiles">
      <div v-for="section in children" :key="section.id" class="row section-tile">
        <input v-if="pick" type="checkbox" :aria-label="'تحديد '+section.name"
          :checked="branchQuestions(section.id).length>0 && countSelected(branchQuestions(section.id))===branchQuestions(section.id).length"
          :indeterminate.prop="countSelected(branchQuestions(section.id))>0 && countSelected(branchQuestions(section.id))<branchQuestions(section.id).length"
          @change="toggle(branchQuestions(section.id),$event.target.checked)">
        <button type="button" @click="position=section.id">{{section.name}} <small>· {{branchQuestions(section.id).length}}</small></button>
      </div>
    </div>
    <div v-if="!pick" class="row wrap">
      <button type="button" @click="emit('add',position)">إضافة سؤال هنا</button>
      <button type="button" :disabled="!branchQuestions(position).length && position!==''" @click="emit('start',position ? branchQuestions(position) : questions)">اختبر هذا القسم</button>
      <template v-if="chosen.length">
        <label>نقل الأسئلة إلى<select v-model="questionDestination"><option value="">جذر المكتبة</option><option v-for="section in sections" :key="section.id" :value="section.id">{{sectionTrail(sections,section.id).map(item=>item.name).join(' / ')}}</option></select></label>
        <button type="button" @click="moveQuestions">نقل المحدد</button>
      </template>
    </div>
    <ul v-if="local.length" class="section-questions">
      <li v-for="q in local" :key="q.id" class="row between">
        <label class="check grow" dir="auto">
          <input v-if="pick" type="checkbox" :checked="selected.has(q.id)" @change="toggle([q],$event.target.checked)">
          <input v-else v-model="chosen" type="checkbox" :value="q.id">{{q.text}}
        </label>
        <button v-if="!pick" type="button" @click="emit('edit',q)">تعديل</button>
      </li>
    </ul>
    <p v-if="!local.length && !children.length" class="muted">القسم فارغ.</p>
    <details v-if="!pick && trash.length">
      <summary>سلة الأقسام · {{trash.length}}</summary>
      <div v-for="entry in trash" :key="entry.id" class="row between">
        <span>{{entry.name}} · {{entry.questions.length}} سؤال</span><button @click="restoreSection(entry)">استرجاع</button>
      </div>
    </details>
  </div>
</template>

<style scoped>
.section-tiles {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:.5rem}
.section-tile button {width:100%;justify-content:space-between}
.section-questions {list-style:none;padding:0;margin:0;max-height:28rem;overflow:auto}
.section-questions li {padding:.35rem;border-bottom:1px solid var(--border)}
</style>
