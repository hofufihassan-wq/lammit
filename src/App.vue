<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, BookOpenText, Coffee, ChartNoAxesColumnIncreasing, ClipboardCheck,
  Copy, Download, FileQuestion, GripVertical, History, House, Moon, Pencil, Play, Plus, Search,
  Settings, Sparkles, Sun, Target, Trash2, Upload, X
} from '@lucide/vue'
import QuestionEditor from './QuestionEditor.vue'
import BulkImport from './BulkImport.vue'
import Quiz from './Quiz.vue'
import Result from './Result.vue'
import ConfirmRun from './ConfirmRun.vue'
import MathFolders from './MathFolders.vue'
import GeneralQuestionTable from './GeneralQuestionTable.vue'
import { arabicNumber, generalLibraryId, inMathFolder, mathLibraryId, mathOperations, questionFolder } from './library-folders'
import LibraryIcon from './LibraryIcon.vue'
import LibraryIconPicker from './LibraryIconPicker.vue'
import SettingsView from './SettingsView.vue'
import QuizOptions from './QuizOptions.vue'
import SyncPanel from './SyncPanel.vue'
import { answered, copy, correctAnswer, createRun, date, duration, grade, id, labels, preferences, summary } from './model'
import { csv, importLibrary, safeImage } from './imports'
import { download, imageFile, load, save } from './storage'
import { isHexColor, nextTheme, palette, themeLabels } from './appearance'
import { effectAvailability, makeAudioFeedback, voiceAvailability } from './audio-feedback'
import { audioDefaults, audioSettings, feedbackTier } from './audio-policy'
import { freshLibraries, mergeParticipants, snapshot, starterVersion } from './workspace-data'
import { useCloudSync } from './use-cloud-sync'

const state = reactive({ starterVersion, libraries:[], results:[], participants:[], settings:{...preferences}, active:null })
const page = ref('home'), libId = ref(''), resultId = ref('')
const modal = ref(''), dialog = ref(null), modalError = ref(''), ready = ref(false), notice = ref(''), storageError = ref('')
const saving = ref(false), audioError = ref('')
const audio = makeAudioFeedback(message=>{audioError.value=message})
const audioStatus = computed(() => audioError.value || (!voiceAvailability.male || !voiceAvailability.female
  ? 'التعليق الصوتي العربي يحتاج ملفات Google المولّدة مسبقًا. المؤثرات المتاحة تعمل بشكل مستقل.'
  : ''))
const editor = ref(null), editorKey = ref(0), libraryForm = ref(null), moveTo = ref('')
const mathOperation = ref(''), mathNumber = ref(0)
const selected = ref([]), drag = ref(''), questionSearch = ref(''), questionType = ref('')
const libSearch = ref(''), libSort = ref('new')
const historySearch = ref(''), historyLibrary = ref(''), historyDate = ref(''), historySort = ref('new')
const now = ref(Date.now())
const library = computed(() => state.libraries.find(l=>l.id===libId.value))
const result = computed(() => state.results.find(r=>r.id===resultId.value))
const setup = ref(null)
const system = matchMedia('(prefers-color-scheme: dark)')
const darkSystem = ref(system.matches)
const theme = computed(() => state.settings.theme==='system' ? (darkSystem.value?'dark':'light') : state.settings.theme)
const nav = [
  { key:'home', label:'الرئيسية', icon:House },
  { key:'libraries', label:'مكتباتي', icon:BookOpen },
  { key:'history', label:'سجل الاختبارات', icon:History },
  { key:'settings', label:'الإعدادات', icon:Settings }
]
const themeIcons = {coffee:Coffee, light:Sun, dark:Moon}
const testing = computed(() => ['quiz','confirm'].includes(page.value))
const currentPalette = computed(() => palette(theme.value,state.settings))
const accents = ['#8b7cf6','#43b7a4','#d68b55','#599eee','#d975a4']
const recent = computed(() => [...state.results].sort((a,b)=>b.ended-a.ended).slice(0,3))
const overall = computed(() => statistics(state.results))
const metrics = computed(() => [
  {label:'المكتبات',value:state.libraries.length,icon:BookOpen,tone:'violet'},
  {label:'إجمالي الأسئلة',value:state.libraries.reduce((n,l)=>n+l.questions.length,0),icon:FileQuestion,tone:'blue'},
  {label:'الاختبارات المكتملة',value:state.results.length,icon:ClipboardCheck,tone:'green'},
  {label:'متوسط النتائج',value:state.results.length ? overall.value.average+'٪' : '—',icon:Target,tone:'orange'}
])
const filteredLibraries = computed(() => state.libraries.filter(l=>contains(l.name+' '+l.description,libSearch.value))
  .sort((a,b)=>libSort.value==='name'?a.name.localeCompare(b.name,'ar'):libSort.value==='size'?b.questions.length-a.questions.length:b.updated-a.updated))
const isMath = computed(()=>library.value?.id===mathLibraryId)
const folderName = computed(()=>mathOperations.find(item=>item.id===mathOperation.value)?.title || 'أسئلة أخرى')
const exploreMath = computed(()=>isMath.value && !mathNumber.value && mathOperation.value!=='other' && !questionSearch.value.trim() && !questionType.value)
const questionScope = computed(() => (library.value?.questions || []).map((q,i)=>({q,i}))
  .filter(({q})=>!isMath.value || inMathFolder(q,mathOperation.value,mathNumber.value)))
const filteredQuestions = computed(() => questionScope.value
  .filter(({q})=>contains(q.text,questionSearch.value) && (!questionType.value || q.type===questionType.value)))

const history = computed(() => state.results.filter(r=>contains(r.name,historySearch.value) && contains(r.title,historyLibrary.value) &&
  (!historyDate.value || new Date(r.ended).toLocaleDateString('sv-SE')===historyDate.value))
  .sort((a,b)=>historySort.value==='score'?summary(b).percent-summary(a).percent:b.ended-a.ended))
const historyStats = computed(() => statistics(history.value))
const trend = computed(() => [...history.value].sort((a,b)=>a.ended-b.ended).slice(-12))
const available = computed(() => setup.value?.retry?.questions ?? setup.value?.subset?.questions ?? setup.value?.ids.flatMap(key=>state.libraries.find(l=>l.id===key)?.questions || []) ?? [])
const participants = computed(() => [...state.participants].sort((a,b)=>a.name.localeCompare(b.name,'ar')))
const activeAnswered = computed(() => state.active?.questions.filter(q=>answered(state.active.answers[q.id])).length || 0)
let interval, toastTimer
let writing = Promise.resolve()
let saveScheduled = false
let revision = 0
let pendingWrites = 0
function persist() {
  if (!ready.value || saveScheduled) return
  saveScheduled = true
  saving.value = true
  queueMicrotask(saveState)
}
function saveState() {
  saveScheduled = false
  const payload = snapshot(state)
  pendingWrites++
  writing = writing.then(async()=>{
    try { revision = await save(payload,revision); storageError.value=''; cloud.schedule() }
    catch (error) {
      storageError.value=error?.code==='STORAGE_CONFLICT' ? error.message : 'تعذّر حفظ البيانات على هذا الجهاز. تحقّق من مساحة التخزين أو صدّر نسخة احتياطية.'
    } finally {
      pendingWrites--
      if (!pendingWrites && !saveScheduled) saving.value=false
    }
  })
}
watch(state,persist,{deep:true,flush:'sync'})
const cloud = useCloudSync({
  getSnapshot:()=>snapshot(state),
  pristine:()=>JSON.stringify(snapshot(state))===JSON.stringify({
    starterVersion,libraries:freshLibraries(),results:[],participants:[],settings:preferences,active:null
  }),
  flush:flushStorage,
  applySnapshot:applyCloudSnapshot
})
const {connector,session,status:syncStatus,message:syncMessage,busy:syncBusy,conflict:syncConflict}=cloud
async function flushStorage() {
  await Promise.resolve()
  await writing
  if (storageError.value) throw new Error(storageError.value)
}
async function applyCloudSnapshot(data) {
  if (data?.starterVersion!==starterVersion || !Array.isArray(data.libraries) || !Array.isArray(data.results) ||
    !Array.isArray(data.participants) || !data.settings || typeof data.settings!=='object') {
    throw new Error('صيغة النسخة المشتركة غير مدعومة في هذا الإصدار.')
  }
  state.libraries=data.libraries
  state.results=data.results
  state.participants=mergeParticipants(data.participants)
  state.settings=cleanSettings(data.settings)
  state.active=data.active || null
  if (['quiz','confirm','result','questions','setup'].includes(page.value)) go('home')
  await flushStorage()
}
function contains(value,query) { return value.toLowerCase().includes(query.trim().toLowerCase()) }
function statistics(results) {
  const rows = results.map(summary)
  const correct = rows.reduce((n,r)=>n+r.correct,0)
  const answers = rows.reduce((n,r)=>n+r.correct+r.wrong+r.pending,0)
  return {average:rows.length ? Math.round(rows.reduce((n,r)=>n+r.percent,0)/rows.length):0,
    highest:Math.max(0,...rows.map(r=>r.percent)),answers, accuracy:answers?Math.round(correct/answers*100):0}
}
function toast(message) {
  notice.value=message
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>notice.value='',3000)
}
watch(()=>audioSettings(state.settings),audio.configure,{immediate:true,flush:'sync'})
function audioInteraction(event) {
  if (!event.isTrusted) return
  audio.unlock()
  if (event.type==='click' && event.target.closest('button')) audio.ui('click')
}
function previewFeedback(track) { audioError.value=''; audio.preview(track) }
function resetAudio() {
  Object.assign(state.settings,audioDefaults)
  audioError.value=''
}
function finishSound(graded,finish=false) {
  audio.result(feedbackTier(summary(graded)),{finish})
}
function go(key) {
  if (key==='setup') { configure(); return }
  page.value=key
  window.scrollTo(0,0)
}
function setMathFolder(operation='',number=0) {
  mathOperation.value=operation
  mathNumber.value=number
  selected.value=[]
  questionSearch.value=''
  questionType.value=''
  window.scrollTo(0,0)
}
function openLibrary(key) {
  libId.value=key
  setMathFolder()
  go('questions')
}
function assignMathFolder(q,previous) {
  if (!isMath.value) return q
  const folder=previous ? questionFolder(previous) : mathNumber.value ? {operation:mathOperation.value,number:mathNumber.value} : null
  return folder ? {...q,folder} : q
}
function startTableTest() {
  configure([library.value.id],null,false,{
    title:folderName.value+' · '+arabicNumber.format(mathNumber.value),
    questions:questionScope.value.map(({q})=>q)
  })
}
async function showModal(key) {
  modalError.value=''
  modal.value=key
  await nextTick()
  if (modal.value===key && !dialog.value.open) dialog.value.showModal()
}
function close() { dialog.value?.close(); modal.value='' }
async function attach(event,target) {
  try { target.image = await imageFile(event.target.files[0]); modalError.value='' }
  catch (err) { modalError.value=err.message; toast(err.message) }
}
function editLibrary(item) {
  libraryForm.value=item?copy(item):{id:id(),name:'',description:'',color:accents[0],icon:'book',image:'',questions:[],updated:Date.now()}
  showModal('library')
}
function saveLibrary() {
  const form=copy(libraryForm.value)
  if (!form.name.trim()) return
  form.name=form.name.trim(); form.updated=Date.now()
  const index=state.libraries.findIndex(l=>l.id===form.id)
  if (index<0) state.libraries.push(form)
  else state.libraries.splice(index,1,form)
  close(); toast('تم حفظ المكتبة')
  if (index<0) openLibrary(form.id)
}
function duplicateLibrary(item) {
  const clone=copy(item); clone.id=id(); clone.name+=' (نسخة)'; clone.updated=Date.now()
  clone.questions.forEach(q=>q.id=id())
  state.libraries.push(clone); toast('تم نسخ المكتبة')
}
function removeLibrary(item) {
  if (!confirm('حذف مكتبة «'+item.name+'» وأسئلتها؟')) return
  state.libraries=state.libraries.filter(l=>l.id!==item.id)
  if (page.value==='questions') go('libraries')
}
async function importLibraries(event) {
  const file=event.target.files[0]; event.target.value=''
  if (!file) return
  try {
    const raw=JSON.parse(await file.text())
    const libraries=(Array.isArray(raw)?raw:[raw]).map(importLibrary)
    state.libraries.push(...libraries); toast('تم استيراد المكتبات')
  } catch (err) { toast(err.message) }
}
function editQuestion(q) { editor.value=q || null; editorKey.value++; showModal('question') }
function saveQuestion(q,again) {
  const index=library.value.questions.findIndex(x=>x.id===q.id)
  if (index<0) library.value.questions.push(assignMathFolder(q))
  else library.value.questions.splice(index,1,assignMathFolder(q,library.value.questions[index]))
  changed()
  if (!again) close()
  toast('تم حفظ السؤال')
}
function changed() { library.value.updated=Date.now() }
function addQuestions(questions) { library.value.questions.push(...questions.map(q=>assignMathFolder(q))); changed(); close(); toast('تمت إضافة الأسئلة') }
function duplicateQuestion(q,i) { library.value.questions.splice(i+1,0,assignMathFolder({...copy(q),id:id()},q)); changed() }
function deleteQuestions(ids) {
  if (!confirm('حذف '+ids.length+' من الأسئلة المحددة؟')) return
  library.value.questions=library.value.questions.filter(q=>!ids.includes(q.id))
  selected.value=selected.value.filter(key=>!ids.includes(key)); changed()
}
function reorder(key,index) {
  const list=[...library.value.questions]
  const from=list.findIndex(q=>q.id===key)
  if (from<0 || index<0 || index>=list.length || from===index) return
  list.splice(index,0,list.splice(from,1)[0])
  library.value.questions=list; changed()
}
function moveQuestions() {
  const target=state.libraries.find(l=>l.id===moveTo.value)
  if (!target) return
  target.questions.push(...library.value.questions.filter(q=>selected.value.includes(q.id)))
  library.value.questions=library.value.questions.filter(q=>!selected.value.includes(q.id))
  target.updated=Date.now(); changed(); selected.value=[]; close()
}
function configure(ids=[],retry=null,wrong=false,subset=null) {
  const questions=retry?.questions.filter((_,i)=>!wrong || retry.rows[i].state==='wrong')
  setup.value={name:retry?.name || '',image:retry?.avatar || '',ids:retry?.libraries || ids, size:'all', custom:1,
    time:retry?(retry.minutes || 0):0, customTime:5,
    options:{...(retry?.options || state.settings)},
    retry:retry?{title:retry.title,questions}:null,subset}
  if (retry && ![0,5,10,15,30,60].includes(retry.minutes)) {setup.value.time='custom'; setup.value.customTime=retry.minutes}
  page.value='setup'; window.scrollTo(0,0)
}
function chooseParticipant() {
  const item=participants.value.find(r=>r.name===setup.value.name)
  if (item) setup.value.image=item.avatar || ''
}
function begin() {
  const form=setup.value
  const limit=form.size==='all'?available.value.length:Number(form.size==='custom'?form.custom:form.size)
  const minutes=Number(form.time==='custom'?form.customTime:form.time)
  if (!form.name.trim() || !Number.isInteger(limit) || limit<1 || limit>available.value.length || !Number.isFinite(minutes) || minutes<0 || (form.time==='custom' && minutes<=0)) {
    toast('أدخل اسم المتسابق وراجع عدد الأسئلة والمدة.'); return
  }
  if (state.active && !confirm('استبدال الاختبار الجاري؟')) return
  const title=form.retry?.title || form.subset?.title || form.ids.map(key=>state.libraries.find(l=>l.id===key)?.name).filter(Boolean).join(' + ')
  const name=form.name.trim().replace(/\s+/gu,' ')
  state.participants=mergeParticipants(state.participants,[{name,avatar:form.image}])
  state.active=createRun({name,avatar:form.image,libraries:[...form.ids],title,questions:available.value,options:form.options,limit,minutes})
  now.value=Date.now(); go('quiz')
}
function answer(value) {
  const run=state.active, q=run.questions[run.pos]
  if (run.deadline && Date.now()>=run.deadline) { submit(); return }
  if (!run.locked[q.id]) run.answers[q.id]=value
}
function move(index) {
  const run=state.active, q=run.questions[run.pos]
  if (!run.options.edit && answered(run.answers[q.id])) run.locked[q.id]=true
  run.pos=index; audio.ui('transition')
}
function mark() {
  const run=state.active, key=run.questions[run.pos].id
  run.marked=run.marked.includes(key)?run.marked.filter(x=>x!==key):[...run.marked,key]
}
function submit() {
  const run=state.active
  if (!run) return
  const previous=state.results.find(r=>r.id===run.id)
  const graded=previous || grade(run)
  if (!previous) state.results.unshift(graded)
  state.active=null; close(); if (!previous) finishSound(graded,true); showResult(run.id)
}
function requestSubmit() { if (state.active.options.confirm) go('confirm'); else submit() }
function showResult(key) { resultId.value=key; go('result') }
function manualGrade(index,correct) {
  const pending=summary(result.value).pending
  result.value.rows[index]={state:correct?'correct':'wrong',points:correct?result.value.questions[index].points:0}
  if (pending && !summary(result.value).pending) finishSound(result.value)
}
function clearResult(item) {
  if (confirm('حذف نتيجة '+item.name+'؟')) state.results=state.results.filter(r=>r.id!==item.id)
}
function exportResults() {
  const safe = value => /^[\s]*[=+\-@]/.test(value) ? "'"+value : value
  download('results.csv','\uFEFF'+csv([['المتسابق','الاختبار','التاريخ','الأسئلة','الصحيحة','الخاطئة','النسبة','الوقت'],
    ...history.value.map(r=>{const s=summary(r);return [safe(r.name),safe(r.title),date(r.ended),r.questions.length,s.correct,s.wrong,s.percent,duration(r.elapsed)]})]))
}
const backup = ref(null), restoreMode = ref('merge')
async function selectBackup(event) {
  const file=event.target.files[0]; event.target.value=''
  if (!file) return
  try {
    const raw=JSON.parse(await file.text())
    if (raw.version!==1 || !Array.isArray(raw.libraries) || !Array.isArray(raw.results) || typeof raw.settings!=='object' || !raw.settings) throw new Error('صيغة النسخة الاحتياطية غير معروفة.')
    if (raw.libraries.some(l=>typeof l?.id!=='string' || !Array.isArray(l.questions) || l.questions.some(q=>typeof q?.id!=='string'))) throw new Error('معرّفات المكتبات أو الأسئلة تالفة.')
    const libraries=raw.libraries.map(l=>{
      const source=l.id===mathLibraryId ? {...l,questions:l.questions.map(q=>({...q,folder:questionFolder(q)}))} : l
      return {...importLibrary(source),id:l.id,updated:Number.isFinite(l.updated)?l.updated:Date.now()}
    })
    const validateRun=(run,completed)=>{
      if (typeof run?.id!=='string' || typeof run.name!=='string' || typeof run.title!=='string' || !Array.isArray(run.libraries) ||
        !Array.isArray(run.questions) || !run.questions.length || !run.questions.every(q=>typeof q?.id==='string') || !run.answers ||
        !Object.values(run.answers).every(x=>typeof x==='string') || !Array.isArray(run.marked) || !run.locked ||
        !Number.isFinite(run.started) || !Number.isFinite(run.deadline) || !Number.isInteger(run.pos) || run.pos<0 || run.pos>=run.questions.length ||
        (completed && (!Number.isFinite(run.ended) || !Number.isFinite(run.elapsed) || !Array.isArray(run.rows) ||
          run.rows.length!==run.questions.length || run.rows.some((row,i)=>!['correct','wrong','blank','pending'].includes(row?.state) || !Number.isFinite(row.points) || row.points<0 || row.points>run.questions[i].points)))) throw new Error('بيانات أحد الاختبارات تالفة.')
      const normalized=importLibrary({name:'نسخة',questions:run.questions}).questions
      const answers={},questions=normalized.map((q,i)=>{
        const original=run.questions[i],value=run.answers[original.id]
        if(value) answers[original.id]=q.type==='text'?value:q.options[original.options.findIndex(o=>o.id===value)]?.id || ''
        return {...q,id:original.id}
      })
      return {...run,questions,answers,avatar:safeImage(run.avatar),options:cleanSettings(run.options)}
    }
    const results=raw.results.map(r=>validateRun(r,true))
    const active=raw.active?validateRun(raw.active,false):null
    const collected=mergeParticipants(results.slice().reverse(),active?[active]:[],Array.isArray(raw.participants)?raw.participants:[])
      .map(item=>({...item,avatar:safeImage(item.avatar)}))
    backup.value={libraries,results,active,participants:collected,settings:cleanSettings(raw.settings)}
    restoreMode.value='merge'; showModal('backup')
  } catch (err) { toast(err.message) }
}
function cleanSettings(input) {
  const settings={...preferences}
  for (const key of Object.keys(settings)) if (typeof input?.[key]===typeof settings[key]) settings[key]=input[key]
  if (!Object.hasOwn(themeLabels,settings.theme)) settings.theme=preferences.theme
  if (!isHexColor(settings.darkAccent)) settings.darkAccent=preferences.darkAccent
  if (!isHexColor(settings.lightAccent)) settings.lightAccent=preferences.lightAccent
  settings.coffeeShade=Math.min(100,Math.max(0,settings.coffeeShade))
  if (!['list','grid'].includes(settings.reviewLayout)) settings.reviewLayout=preferences.reviewLayout
  settings.font=Math.min(125,Math.max(90,settings.font))
  Object.assign(settings,audioSettings(input))
  return settings
}
function restore() {
  const data=backup.value
  if (restoreMode.value==='replace') {
    if (!confirm('استبدال جميع البيانات الحالية بالنسخة الاحتياطية؟')) return
    Object.assign(state,data)
  } else {
    for (const key of ['libraries','results']) {
      const existing=new Set(state[key].map(item=>item.id))
      state[key].push(...data[key].filter(item=>{if(existing.has(item.id)) return false;existing.add(item.id);return true}))
    }
    state.participants=mergeParticipants(data.participants,state.participants)
    state.active ||= data.active
  }
  close(); toast('تم استيراد النسخة الاحتياطية')
}
function tick() {
  now.value=Date.now()
  if (state.active?.deadline && now.value>=state.active.deadline) submit()
}
const syncSystem = event => darkSystem.value=event.matches
watch(theme,value=>document.documentElement.dataset.theme=value,{immediate:true})
watch(currentPalette, styles=>{
  const root=document.documentElement.style
  for (const property of ['--bg','--card','--field','--border','--accent','--accent-text','--hero','--hero-accent','--primary-ink']) {
    if (styles[property]) root.setProperty(property,styles[property])
    else root.removeProperty(property)
  }
},{immediate:true})
watch(()=>state.settings.font,value=>document.documentElement.style.fontSize=value+'%',{immediate:true})
async function initialize() {
  let data=await load()
  if (data?.starterVersion===starterVersion) return data
  const existing=data?.libraries || []
  const starters=freshLibraries().filter(starter=>!existing.some(item=>item.id===starter.id))
  const results=data?.results || []
  const active=data?.active || null
  const migrated={
    starterVersion, libraries:[...existing,...starters], results, active,
    participants:mergeParticipants(results.slice().reverse(),active?[active]:[],data?.participants),
    settings:cleanSettings(data?.settings)
  }
  try { return {...migrated,revision:await save(migrated,data?.revision || 0)} }
  catch (error) {
    if (error?.code!=='STORAGE_CONFLICT') throw error
    data=await load()
    if (data?.starterVersion!==starterVersion) throw error
    return data
  }
}
onMounted(async()=>{
  system.addEventListener('change',syncSystem)
  try {
    const stored=await initialize()
    revision=stored.revision || 0
    state.libraries=stored.libraries
    state.results=stored.results
    state.participants=stored.participants || []
    state.active=stored.active
    state.settings=cleanSettings(stored.settings)
  } catch { storageError.value='تعذّرت قراءة البيانات المحلية.' }
  ready.value=true
  tick(); interval=setInterval(tick,250)
  if (!storageError.value) cloud.start()
})
onUnmounted(()=>{clearInterval(interval);clearTimeout(toastTimer);system.removeEventListener('change',syncSystem);audio.stop()})
</script>

<template>
  <div class="app" :class="{'no-motion':!state.settings.motion}" @pointerdown.capture="audioInteraction" @keydown.capture="audioInteraction" @click.capture="audioInteraction">
    <header class="topbar">
      <div class="shell header-inner" :class="{'in-quiz':testing}">
        <button class="brand" aria-label="اختبرني، الرئيسية" @click="testing?showModal('exit'):go('home')"><span class="brand-icon"><ClipboardCheck :size="22"/></span><span>اختبرني</span></button>
        <nav v-if="!testing" aria-label="التنقل الرئيسي"><button v-for="n in nav" :key="n.key" :class="{active:page===n.key || n.key==='libraries' && page==='questions'}" :aria-current="page===n.key?'page':undefined" @click="go(n.key)"><component :is="n.icon" :size="17"/>{{n.label}}</button></nav>
        <button class="theme-button" :aria-label="'الثيم الحالي: '+themeLabels[theme]+'، التبديل إلى '+themeLabels[nextTheme(theme)]" @click="state.settings.theme=nextTheme(theme)">
          <component :is="themeIcons[theme]" :size="18"/><span>{{themeLabels[theme]}}</span>
        </button>
      </div>
    </header>
    <main class="shell main">
      <p v-if="storageError" class="panel error" role="alert">{{storageError}}</p>
      <Transition name="page-content" mode="out-in">
      <div :key="page" class="page-stage">
      <div v-if="!ready" class="loading" role="status">جارٍ تحميل بياناتك…</div>
      <template v-else-if="page==='home'">
        <section class="hero">
          <div class="hero-content">
            <span class="hero-tag"><Sparkles :size="15"/> مساحة اختباراتك الشخصية</span>
            <h1>اختبر معلوماتك،<br><span>وطوّر مستواك.</span></h1>
            <p>أنشئ اختباراتك، راجع أخطاءك، وتابع تقدّمك في مكان واحد.</p>
            <div class="row wrap"><button class="primary" @click="configure()"><Play :size="19"/> بدء اختبار جديد</button><button class="hero-secondary" @click="go('libraries')"><BookOpen :size="19"/> مكتباتي</button></div>
          </div>
          <div class="hero-art" aria-hidden="true"><img src="./assets/hero.webp" alt=""></div>
        </section>
        <section v-if="state.active" class="panel row between wrap resume"><div><strong>اختبار غير مكتمل</strong><p class="muted">{{state.active.title}} · {{state.active.name}}</p></div><button class="primary" @click="go('quiz')">استكمال الاختبار <ArrowLeft :size="17"/></button></section>
        <section class="section">
          <div class="section-title row between"><h2>نظرة عامة</h2><ChartNoAxesColumnIncreasing :size="21"/></div>
          <div class="stats-grid"><article v-for="metric in metrics" :key="metric.label" class="panel metric"><span class="icon-box" :class="metric.tone"><component :is="metric.icon" :size="20"/></span><span>{{metric.label}}</span><strong>{{metric.value}}</strong></article></div>
        </section>
        <div class="home-grid section">
          <section class="panel home-panel">
            <div class="row between wrap"><div class="row"><span class="icon-box violet"><BookOpen :size="19"/></span><h2>مكتباتي</h2></div><button class="text-button" @click="go('libraries')">عرض المكتبات <ArrowLeft :size="16"/></button></div>
            <div v-if="!state.libraries.length" class="empty"><span class="empty-art"><BookOpenText :size="35"/><Sparkles :size="15"/></span><h3>مكتبتك الأولى تبدأ هنا</h3><p>اجمع أسئلتك في مكتبة خاصة وابدأ اختبارك الأول.</p><button class="primary" @click="editLibrary()"><Plus :size="17"/> أنشئ مكتبتك الأولى</button></div>
            <div v-else class="home-list"><button v-for="l in filteredLibraries.slice(0,3)" :key="l.id" @click="openLibrary(l.id)"><BookOpen :size="17"/><strong>{{l.name}}</strong><small>{{l.questions.length}} سؤال</small></button></div>
          </section>
          <section class="panel home-panel">
            <div class="row between wrap"><div class="row"><span class="icon-box blue"><History :size="19"/></span><h2>آخر الاختبارات</h2></div><button class="text-button" @click="go('history')">عرض السجل <ArrowLeft :size="16"/></button></div>
            <div v-if="!state.results.length" class="empty"><span class="empty-art blue"><ClipboardCheck :size="35"/><Sparkles :size="15"/></span><h3>لا توجد اختبارات مكتملة</h3><p>ستظهر أحدث نتائجك هنا بعد تسليم أول اختبار.</p></div>
            <div v-else class="home-list"><button v-for="r in recent" :key="r.id" @click="showResult(r.id)"><ClipboardCheck :size="17"/><strong>{{r.name}} <small>{{date(r.ended)}}</small></strong><span>{{summary(r).percent}}٪</span></button></div>
          </section>
        </div>
      </template>

      <template v-else-if="page==='libraries'">
        <div class="page-title row between wrap"><div><h1>مكتباتي</h1><p class="muted">أنشئ مكتباتك الخاصة ونظّم أسئلتك.</p></div><div class="row wrap"><label class="button"><Upload :size="17"/> استيراد مكتبة <input class="sr-only" type="file" accept=".json" @change="importLibraries"></label><button class="primary" @click="editLibrary()"><Plus :size="17"/> إنشاء مكتبة</button></div></div>
        <div v-if="state.libraries.length" class="toolbar row wrap"><label class="search grow"><Search :size="18"/><input v-model="libSearch" aria-label="بحث عن مكتبة" placeholder="بحث عن مكتبة"></label><label class="inline">الترتيب<select v-model="libSort"><option value="new">آخر تعديل</option><option value="name">الاسم</option><option value="size">عدد الأسئلة</option></select></label></div>
        <div v-if="!filteredLibraries.length" class="empty panel"><span class="empty-art"><BookOpenText :size="35"/></span><h2>{{state.libraries.length?'لا توجد نتائج':'لا توجد مكتبات بعد'}}</h2><button v-if="!state.libraries.length" class="primary" @click="editLibrary()"><Plus :size="17"/> أنشئ مكتبتك الأولى</button></div>
        <div class="library-grid">
          <article v-for="l in filteredLibraries" :key="l.id" class="panel stack library-card" :style="{'--library-color':l.color}">
            <div v-if="l.image" class="library-cover"><img class="library-image" :src="l.image" :alt="l.name"><LibraryIcon :name="l.icon" :color="l.color" compact class="library-cover-logo"/></div>
            <LibraryIcon v-else :name="l.icon" :color="l.color"/>
            <h2>{{l.name}}</h2><p v-if="l.description" class="muted">{{l.description}}</p><p class="muted">{{l.questions.length}} سؤال · {{date(l.updated)}}</p>
            <div class="row wrap"><button class="primary" :disabled="!l.questions.length" @click="configure([l.id])"><Play :size="16"/> بدء اختبار</button><button @click="openLibrary(l.id)">إدارة الأسئلة</button></div>
            <div class="row library-tools"><button aria-label="تعديل المكتبة" title="تعديل المكتبة" @click="editLibrary(l)"><Pencil :size="16"/></button><button aria-label="نسخ المكتبة" title="نسخ المكتبة" @click="duplicateLibrary(l)"><Copy :size="16"/></button><button aria-label="تصدير المكتبة" title="تصدير المكتبة" @click="download(l.name+'.json',l)"><Download :size="16"/></button><button aria-label="حذف المكتبة" title="حذف المكتبة" @click="removeLibrary(l)"><Trash2 :size="16"/></button></div>
          </article>
        </div>
      </template>

      <template v-else-if="page==='questions' && library">
        <nav class="row wrap folder-path" aria-label="مسار المكتبة">
          <button class="text-button" @click="go('libraries')"><ArrowRight :size="17"/> مكتباتي</button>
          <button v-if="isMath && mathOperation" class="text-button" @click="setMathFolder()">الرياضيات</button>
          <button v-if="isMath && mathNumber" class="text-button" @click="setMathFolder(mathOperation)">{{folderName}}</button>
        </nav>
        <div class="page-title row between wrap"><div><h1>{{isMath && mathNumber ? 'جدول '+arabicNumber.format(mathNumber)+' · '+folderName : isMath && mathOperation ? folderName : library.name}}</h1>
          <p class="muted">{{isMath && mathOperation ? arabicNumber.format(questionScope.length)+' سؤالًا' : library.description || library.questions.length+' سؤال'}}</p></div><div class="row wrap"><button v-if="isMath && mathNumber" :disabled="!questionScope.length" @click="startTableTest"><Play :size="17"/> اختبر هذا الجدول</button><button @click="showModal('bulk')"><Upload :size="17"/> إضافة جماعية</button><button class="primary" @click="editQuestion()"><Plus :size="17"/> إضافة سؤال</button></div></div>
        <div class="toolbar row wrap"><label class="search grow"><Search :size="18"/><input v-model="questionSearch" aria-label="بحث في الأسئلة" placeholder="بحث في الأسئلة"></label><label class="inline">نوع السؤال<select v-model="questionType"><option value="">الكل</option><option v-for="(label,key) in labels" :key="key" :value="key">{{label}}</option></select></label></div>
        <div v-if="selected.length" class="panel row wrap"><strong>{{selected.length}} محدد</strong><button :disabled="state.libraries.length<2" @click="moveTo='';showModal('move')">نقل إلى مكتبة أخرى</button><button @click="deleteQuestions(selected)">حذف المحدد</button></div>
        <Transition name="folder-content" mode="out-in">
          <MathFolders v-if="exploreMath" :key="mathOperation || 'operations'" :questions="library.questions" :operation="mathOperation"
            @open-operation="setMathFolder($event)" @open-number="setMathFolder(mathOperation,$event)"/>
          <div v-else :key="'rows-'+mathOperation+mathNumber">
        <div v-if="!filteredQuestions.length" class="empty panel"><span class="empty-art"><FileQuestion :size="35"/></span><h2>{{library.questions.length?'لا توجد نتائج':'المكتبة فارغة'}}</h2><p v-if="!library.questions.length">أضف سؤالًا يدويًا أو استورد مجموعة أسئلة.</p></div>
        <GeneralQuestionTable v-if="library.id===generalLibraryId && filteredQuestions.length" :rows="filteredQuestions"
          :total="library.questions.length" v-model:selected="selected" @edit="editQuestion" @duplicate="duplicateQuestion"
          @remove="deleteQuestions([$event])" @reorder="reorder"/>
        <div v-else class="stack">
          <article v-for="({q,i},index) in filteredQuestions" :key="q.id" class="panel row question-row wrap" @dragover.prevent @drop.prevent="reorder(drag,i);drag=''">
            <span class="drag" draggable="true" title="اسحب لترتيب السؤال" @dragstart="drag=q.id;$event.dataTransfer.setData('text/plain',q.id)" @dragend="drag=''"><GripVertical :size="18"/></span>
            <input v-model="selected" type="checkbox" :aria-label="'تحديد سؤال '+(i+1)" :value="q.id">
            <div class="grow"><strong>{{isMath ? index+1 : i+1}}. {{q.text}}</strong><p class="muted">{{labels[q.type]}} · {{q.points}} درجة · {{q.manual?'تصحيح يدوي':correctAnswer(q)}}</p></div>
            <div class="row question-tools wrap"><button aria-label="تحريك للأعلى" :disabled="index===0" @click="reorder(q.id,filteredQuestions[index-1].i)"><ArrowUp :size="16"/></button><button aria-label="تحريك للأسفل" :disabled="index===filteredQuestions.length-1" @click="reorder(q.id,filteredQuestions[index+1].i)"><ArrowDown :size="16"/></button><button aria-label="تعديل السؤال" @click="editQuestion(q)"><Pencil :size="16"/></button><button aria-label="نسخ السؤال" @click="duplicateQuestion(q,i)"><Copy :size="16"/></button><button aria-label="حذف السؤال" @click="deleteQuestions([q.id])"><Trash2 :size="16"/></button></div>
          </article>
        </div>
          </div>
        </Transition>
      </template>

      <template v-else-if="page==='setup' && setup">
        <div class="page-title"><h1>إعداد الاختبار</h1><p class="muted">اختر الأسئلة والطريقة التي تريد الاختبار بها.</p></div>
        <div v-if="state.active" class="panel row between wrap"><strong>لديك اختبار غير مكتمل</strong><button @click="go('quiz')">استكمال الاختبار</button></div>
        <form class="stack" @submit.prevent="begin">
          <div class="setup-grid">
            <section class="panel stack"><h2>بيانات المتسابق</h2><label>اسم المتسابق<input v-model="setup.name" required autocomplete="off" list="participants" @change="chooseParticipant"></label><datalist id="participants"><option v-for="p in participants" :key="p.name" :value="p.name"/></datalist>
              <label v-if="participants.length">المتسابقون المحفوظون<select :value="participants.some(p=>p.name===setup.name)?setup.name:''" @change="setup.name=$event.target.value;chooseParticipant()"><option value="" disabled>اختر اسمًا محفوظًا</option><option v-for="p in participants" :key="p.name" :value="p.name">{{p.name}}</option></select></label>
              <label>صورة شخصية (اختياري)<input type="file" accept="image/*" @change="attach($event,setup)"></label><div v-if="setup.image" class="row"><img class="avatar" :src="setup.image" alt="صورة المتسابق"><button type="button" @click="setup.image=''">إزالة الصورة</button></div>
              <h2>اختر المكتبات</h2><p v-if="setup.retry">{{setup.retry.title}} · إعادة الاختبار</p><p v-else-if="setup.subset">{{setup.subset.title}}</p><p v-else-if="!state.libraries.length" class="muted">أضف مكتبة وأسئلة أولًا. <button type="button" @click="go('libraries')">مكتباتي</button></p>
              <label v-for="l in (setup.retry || setup.subset)?[]:state.libraries" :key="l.id" class="check"><input v-model="setup.ids" type="checkbox" :value="l.id" :disabled="!l.questions.length">{{l.name}} · {{l.questions.length}} سؤال</label>
              <strong>{{available.length}} سؤال متاح</strong>
            </section>
            <section class="panel stack"><h2>عدد الأسئلة والوقت</h2><label>عدد الأسئلة<select v-model="setup.size" aria-label="عدد الأسئلة"><option value="all">جميع الأسئلة</option><option v-for="n in [10,20,30,50]" :key="n" :value="n" :disabled="n>available.length">{{n}} سؤال</option><option value="custom">عدد مخصص</option></select></label>
              <label v-if="setup.size==='custom'">العدد المخصص<input v-model.number="setup.custom" type="number" min="1" :max="available.length" required></label>
              <label>مدة الاختبار<select v-model="setup.time"><option :value="0">بدون مؤقت</option><option v-for="n in [5,10,15,30,60]" :key="n" :value="n">{{n}} دقائق</option><option value="custom">وقت مخصص</option></select></label>
              <label v-if="setup.time==='custom'">الوقت المخصص بالدقائق<input v-model.number="setup.customTime" type="number" min="0.01" max="1440" step="any" required></label>
            </section>
          </div>
          <section class="panel stack"><h2>خيارات الاختبار</h2><QuizOptions :options="setup.options"/></section>
          <button class="primary align-start" :disabled="!available.length" type="submit"><Play :size="17"/> ابدأ الاختبار</button>
        </form>
      </template>

      <Quiz v-else-if="page==='quiz' && state.active" :run="state.active" :now="now" @answer="answer" @move="move" @mark="mark" @submit="requestSubmit" @exit="showModal('exit')"/>
      <ConfirmRun v-else-if="page==='confirm' && state.active" :run="state.active" :answered-count="activeAnswered" :now="now" @back="go('quiz')" @submit="submit"/>
      <Result v-else-if="page==='result' && result" :result="result" :settings="state.settings" @retry="configure([],result,$event)" @go="go" @grade="manualGrade" @layout="state.settings.reviewLayout=$event"/>

      <template v-else-if="page==='history'">
        <div class="page-title row between wrap"><div><h1>سجل الاختبارات</h1><p class="muted">راجع نتائجك وتابع تقدّمك.</p></div><button :disabled="!history.length" @click="exportResults"><Download :size="17"/> تصدير النتائج</button></div>
        <div class="toolbar row wrap"><label class="grow">اسم المتسابق<input v-model="historySearch" placeholder="ابحث باسم المتسابق"></label><label class="grow">اسم المكتبة أو الاختبار<input v-model="historyLibrary" placeholder="ابحث باسم الاختبار"></label><label>تاريخ الاختبار<input v-model="historyDate" type="date"></label><label>الترتيب<select v-model="historySort"><option value="new">الأحدث</option><option value="score">أعلى نتيجة</option></select></label></div>
        <div v-if="history.length" class="stack">
          <div class="stats-grid"><div v-for="m in [{label:'الاختبارات المكتملة',n:history.length},{label:'متوسط النتائج',n:historyStats.average+'٪'},{label:'أعلى نتيجة',n:historyStats.highest+'٪'},{label:'الأسئلة المجاب عنها',n:historyStats.answers},{label:'نسبة الإجابات الصحيحة',n:historyStats.accuracy+'٪'}]" :key="m.label" class="panel metric"><span>{{m.label}}</span><strong>{{m.n}}</strong></div></div>
          <section v-if="state.settings.charts" class="panel stack"><h2>تطور النتائج</h2><div class="trend"><div v-for="r in trend" :key="r.id" :title="date(r.ended)" :style="{'--height':summary(r).percent+'%'}"><span>{{summary(r).percent}}٪</span></div></div></section>
          <article v-for="r in history" :key="r.id" class="panel row between wrap">
            <div class="stack compact"><button class="text-button" @click="showResult(r.id)">{{r.name}} · {{r.title}} <ArrowLeft :size="16"/></button><span class="muted">{{date(r.ended)}} · {{r.questions.length}} سؤال · {{summary(r).correct}} صحيحة · {{summary(r).wrong}} خاطئة · <bdi>{{duration(r.elapsed)}}</bdi></span><span class="muted">{{summary(r).pending?'بانتظار التصحيح':'مكتمل'}}</span></div>
            <div class="row wrap"><strong class="pill">{{summary(r).percent}}٪</strong><button @click="configure([],r)">إعادة الاختبار</button><button aria-label="حذف النتيجة" @click="clearResult(r)"><Trash2 :size="17"/></button></div>
          </article>
        </div>
        <div v-else class="empty panel"><span class="empty-art blue"><History :size="35"/></span><h2>{{state.results.length?'لا توجد نتائج مطابقة':'لا توجد اختبارات مكتملة'}}</h2></div>
      </template>

      <SettingsView v-else-if="page==='settings'" :settings="state.settings" :audio-status="audioStatus"
        :voice-availability="voiceAvailability" :effect-availability="effectAvailability"
        @preview="previewFeedback" @reset-audio="resetAudio">
        <template #sync>
          <SyncPanel :connector="connector" :session="session" :status="syncStatus" :message="syncMessage" :busy="syncBusy" :conflict="syncConflict"
            @auth="cloud.auth" @signout="cloud.signout" @sync="cloud.sync()" @resolve="cloud.sync"/>
        </template>
        <template #backup>
          <div class="stack">
            <p class="muted">قد يؤدي حذف بيانات الموقع من المتصفح إلى فقدان النسخة المحلية. احتفظ بنسخة من مكتباتك ونتائجك.</p>
            <div class="row wrap"><button @click="download('ikhtabirni-backup.json',{version:1,...snapshot(state)})"><Download :size="17"/> تصدير نسخة كاملة</button><button @click="download('libraries.json',state.libraries)">تصدير المكتبات</button><button @click="download('history.json',state.results)">تصدير السجل</button><label class="button"><Upload :size="17"/> استيراد نسخة احتياطية<input class="sr-only" type="file" accept=".json" @change="selectBackup"></label></div>
          </div>
        </template>
      </SettingsView>
      </div>
      </Transition>
    </main>

    <footer class="shell footer"><span class="row"><ClipboardCheck :size="17"/> اختبرني</span><span v-if="saving" role="status">جارٍ حفظ البيانات…</span><span class="footer-credit">تطوير حسن</span></footer>
    <div v-if="notice" class="toast" role="status">{{notice}}</div>
    <dialog ref="dialog" class="dialog" @close="modal=''">
      <div class="row between dialog-heading"><h2>{{{library:libraryForm?.id && state.libraries.some(l=>l.id===libraryForm.id)?'تعديل المكتبة':'إنشاء مكتبة', question:editor?'تعديل السؤال':'إضافة سؤال',bulk:'إضافة جماعية',move:'نقل الأسئلة',exit:'الخروج من الاختبار',backup:'استيراد النسخة الاحتياطية'}[modal]}}</h2><button aria-label="إغلاق" @click="close"><X :size="20"/></button></div>
      <form v-if="modal==='library' && libraryForm" class="stack" @submit.prevent="saveLibrary">
        <label>اسم المكتبة<input v-model="libraryForm.name" required autofocus maxlength="100"></label><label>الوصف (اختياري)<textarea v-model="libraryForm.description" rows="2"/></label>
        <LibraryIconPicker v-model="libraryForm.icon" :color="libraryForm.color"/>
        <label>لون المكتبة<input v-model="libraryForm.color" type="color"></label>
        <label>صورة المكتبة (اختياري)<input type="file" accept="image/*" @change="attach($event,libraryForm)"></label><div v-if="libraryForm.image" class="row"><img class="attachment" :src="libraryForm.image" alt="صورة المكتبة"><button type="button" @click="libraryForm.image=''">إزالة الصورة</button></div>
        <p v-if="modalError" class="error">{{modalError}}</p><button class="primary" type="submit">حفظ المكتبة</button>
      </form>
      <QuestionEditor v-if="modal==='question'" :key="editorKey" :initial="editor" @save="saveQuestion" @close="close"/>
      <BulkImport v-if="modal==='bulk'" :existing="library.questions" @import="addQuestions"/>
      <form v-if="modal==='move'" class="stack" @submit.prevent="moveQuestions"><label>المكتبة الوجهة<select v-model="moveTo" required><option value="" disabled>اختر مكتبة</option><option v-for="l in state.libraries.filter(l=>l.id!==libId)" :key="l.id" :value="l.id">{{l.name}}</option></select></label><button class="primary" type="submit">تأكيد النقل</button></form>
      <div v-if="modal==='exit' && state.active" class="stack"><p>{{state.active.options.autosave?'يمكنك استكمال الاختبار من الرئيسية. سيستمر المؤقت إن كان مفعّلًا.':'الحفظ التلقائي متوقف. ستُفقد المحاولة إذا أغلقت الصفحة.'}}</p><div class="row wrap"><button class="primary" @click="close();go('home')">الخروج إلى الرئيسية</button><button @click="close">متابعة الاختبار</button></div></div>
      <div v-if="modal==='backup'" class="stack"><p>{{backup.libraries.length}} مكتبة · {{backup.results.length}} نتيجة</p><label class="check"><input v-model="restoreMode" type="radio" value="merge">دمج البيانات مع الاحتفاظ بالإعدادات الحالية</label><label class="check"><input v-model="restoreMode" type="radio" value="replace">استبدال البيانات والإعدادات</label><button class="primary" @click="restore">تأكيد الاستيراد</button></div>
    </dialog>
  </div>
</template>
