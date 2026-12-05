<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, BookOpenText, Brain, Coffee,
  Copy, Download, FileQuestion, GripVertical, History, House, Layers, Moon, Pencil, Play, Plus, Search,
  Settings, Sun, Trash2, Upload, X
} from '@lucide/vue'
import ParticipantsView from './ParticipantsView.vue'
import LibrarySections from './LibrarySections.vue'
import { librarySections } from './sections'
import { trainingTemplate } from './training'
import TrainingBuilder from './TrainingBuilder.vue'
import HomeDashboard from './HomeDashboard.vue'
import QuestionEditor from './QuestionEditor.vue'
import BulkImport from './BulkImport.vue'
import Quiz from './Quiz.vue'
import Result from './Result.vue'
import MathFolders from './MathFolders.vue'
import GeneralQuestionTable from './GeneralQuestionTable.vue'
import { arabicNumber, generalLibraryId, inMathFolder, mathLibraryId, mathOperations, questionFolder } from './library-folders'
import LibraryIcon from './LibraryIcon.vue'
import LibraryIconPicker from './LibraryIconPicker.vue'
import SettingsView from './SettingsView.vue'
import ParticipantPicker from './ParticipantPicker.vue'
import LevelsView from './LevelsView.vue'
import QuizQuestionPicker from './QuizQuestionPicker.vue'
import QuizTiming from './QuizTiming.vue'
import { filterQuizQuestions, questionLevel, selectedQuizQuestions } from './quiz-selection'
import { resumeQuestionClock, pauseQuestionClock, advanceQuestionClock, expireQuestion } from './question-clock'
import { answered, copy, correctAnswer, createRun, date, duration, grade, id, labels, preferences, quizLevels, summary } from './model'
import { csv, importLibrary, safeImage } from './imports'
import { download, imageFile, load, save } from './storage'
import { isHexColor, nextTheme, palette, themeLabels } from './appearance'
import { effectAvailability, femaleAvailable, makeAudioFeedback, narrationAvailable } from './audio-feedback'
import { audioDefaults, audioSettings, feedbackTier } from './audio-policy'
import { normalize as normalizeArabic, validTimestamp } from './model'
import { numericPreferences } from './numeric'
import { cleanLevel, cleanLevelInfo, maxSpeedSeconds, passedLevels, quizCount, quizTime, requiredLevel, timeFields, validTestSeconds } from './levels'
import { cleanWheelChance, drawWheelPrize, resultWheel, wheelOptions } from './reward-wheel'
import { freshLibraries, mergeParticipants, migrateParticipants, snapshot, starterVersion, uniqueIds } from './workspace-data'

const state = reactive({ starterVersion, trainingTemplates:[], levels:[], libraryTrash:[], libraries:[], results:[], participants:[], settings:{...preferences}, active:null })
const page = ref('home'), libId = ref(''), resultId = ref('')
const modal = ref(''), dialog = ref(null), modalError = ref(''), ready = ref(false), notice = ref(''), storageError = ref('')
const updateReady=ref(false)
const saving = ref(false), audioError = ref('')
const audio = makeAudioFeedback(message=>{audioError.value=message})
const audioStatus = computed(() => audioError.value || (narrationAvailable
  ? 'التعليق العربي متاح دون اتصال.'
  : 'تعذّر تحميل بعض مقاطع التعليق العربي.'))
const editorSection=ref(undefined)
const questionEditor=ref(null)
const editor = ref(null), editorKey = ref(0), libraryForm = ref(null), moveTo = ref('')
const mathOperation = ref(''), mathNumber = ref(0)
const selected = ref([]), drag = ref(''), questionSearch = ref(''), questionType = ref('')
const questionDifficulty=ref(''), questionTag=ref('')
const copyingQuestions=ref(false)
const libSearch = ref(''), libSort = ref('new')
const historySearch = ref(''), historyLibrary = ref(''), historyDate = ref(''), historySort = ref('new')
const now = ref(Date.now())
const library = computed(() => state.libraries.find(l=>l.id===libId.value))
const result = computed(() => state.results.find(r=>r.id===resultId.value))
const setup = ref(null), setupError=ref(''), participantError=ref(''), freshResult=ref('')
const activeLevels=computed(()=>state.levels.filter(level=>level.status==='active'))
const setupPasses=computed(()=>passedLevels(state.results,setup.value?.participantId))
const setupRequirement=computed(()=>state.settings.sequentialLevels && setup.value?.levelInfo &&
  requiredLevel(state.levels,setup.value.levelInfo.id,setupPasses.value))
const savingReward = ref('')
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
const brandIcon=import.meta.env.BASE_URL+'icon.svg'
const testing = computed(() => page.value==='quiz')
const currentPalette = computed(() => palette(theme.value,state.settings))
const accents = ['#8b7cf6','#43b7a4','#d68b55','#599eee','#d975a4']
const filteredLibraries = computed(() => state.libraries.filter(l=>contains(l.name+' '+l.description,libSearch.value))
  .sort((a,b)=>libSort.value==='name'?a.name.localeCompare(b.name,'ar'):libSort.value==='size'?b.questions.length-a.questions.length:b.updated-a.updated))
const isMath = computed(()=>library.value?.id===mathLibraryId)
const folderName = computed(()=>mathOperations.find(item=>item.id===mathOperation.value)?.title || 'أسئلة أخرى')
const exploreMath = computed(()=>isMath.value && !mathNumber.value && mathOperation.value!=='other' && !questionSearch.value.trim() && !questionType.value && !questionDifficulty.value && !questionTag.value)
const questionScope = computed(() => (library.value?.questions || []).map((q,i)=>({q,i}))
  .filter(({q})=>!isMath.value || inMathFolder(q,mathOperation.value,mathNumber.value)))
const filteredQuestions = computed(() => questionScope.value
  .filter(({q})=>contains(q.text,questionSearch.value) && (!questionType.value || q.type===questionType.value) &&
    (!questionDifficulty.value || questionLevel(q,library.value?.id)===questionDifficulty.value) &&
    contains((q.category || '')+' '+(q.tags || ''),questionTag.value)))

const history = computed(() => state.results.filter(r=>contains(r.name,historySearch.value) && contains(r.title,historyLibrary.value) &&
  (!historyDate.value || new Date(r.ended).toLocaleDateString('sv-SE')===historyDate.value))
  .sort((a,b)=>historySort.value==='score'?summary(b).percent-summary(a).percent:b.ended-a.ended))
const historyStats = computed(() => statistics(history.value))
const trend = computed(() => [...history.value].sort((a,b)=>a.ended-b.ended).slice(-12))
const available = computed(() => {
  const form=setup.value
  if (!form) return []
  const libraryId=form.ids.length===1 ? form.ids[0] : undefined
  if (form.retry) return filterQuizQuestions(form.retry.questions,form,libraryId)
  if (form.subset) return filterQuizQuestions(form.subset.questions,form,libraryId)
  return selectedQuizQuestions(state.libraries,form,true)
})
watch(available,questions=>{
  const form=setup.value
  if (!form) return
  if (typeof form.size==='number' && form.size>questions.length) form.size='all'
  if (form.custom>questions.length) form.custom=Math.max(1,questions.length)
})
const requestedCount=computed(()=>{
  return setup.value ? quizCount(setup.value,available.value.length) : 0
})
watch(()=>setup.value?.name,value=>{if (value?.trim()) participantError.value=''})
const totalTime=computed(()=>setup.value ? quizTime(setup.value) : 0)
watch([available,requestedCount,totalTime,setupRequirement],()=>{setupError.value=''})
watch(()=>setup.value?.mode,mode=>{
  if (mode==='speed' && totalTime.value===0) Object.assign(setup.value,timeFields(60))
})
const participants = computed(() => state.participants.filter(person=>!person.archived).sort((a,b)=>a.name.localeCompare(b.name,'ar')))
let interval, toastTimer
let writing = Promise.resolve()
let saveScheduled = false
let revision = 0
function persist() {
  if (!ready.value) return
  saveScheduled=true
  if (saving.value) return
  saving.value=true
  writing=Promise.resolve().then(saveState)
}
async function saveState() {
  try {
    while (saveScheduled) {
      saveScheduled=false
      revision=await save(snapshot(state),revision)
    }
    storageError.value=''
    return true
  } catch (error) {
    saveScheduled=false
    storageError.value=error?.code==='STORAGE_CONFLICT' ? error.message : 'تعذّر حفظ البيانات على هذا الجهاز. تحقّق من مساحة التخزين أو صدّر نسخة احتياطية.'
    return false
  } finally {
    saving.value=false
  }
}
watch(state,persist,{deep:true,flush:'sync'})
function contains(value,query) { return normalizeArabic(value,true).includes(normalizeArabic(query,true)) }
function statistics(results) {
  const rows = results.map(summary).filter(row=>!row.pending)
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
function audioVisibility() { if (document.hidden) audio.interrupt() }
function previewFeedback(track) { audioError.value=''; audio.preview(track) }
function resetAudio() {
  Object.assign(state.settings,audioDefaults)
  audioError.value=''
}
function finishSound(graded,finish=false) {
  audio.result(feedbackTier(summary(graded)),{finish})
}
function scrollPageTop() { window.scrollTo(0,0) }
function go(key) {
  if (key==='setup') { configure(); return }
  if (key==='quiz') resumeQuestionClock(state.active)
  else if (page.value==='quiz') pauseQuestionClock(state.active)
  if (page.value===key) scrollPageTop()
  page.value=key
}
function setMathFolder(operation='',number=0) {
  mathOperation.value=operation
  mathNumber.value=number
  selected.value=[]
  questionSearch.value=''
  questionType.value=''
  questionDifficulty.value=questionTag.value=''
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
function allowClose() { return modal.value!=='question' || !questionEditor.value?.dirty() || confirm('توجد تعديلات لم تحفظ. إغلاق المحرر؟') }
function close(force=false) {
  if (force!==true && !allowClose()) return
  dialog.value?.close()
  modal.value=''
}
async function attach(event,target) {
  try { target.image = await imageFile(event.target.files[0]); modalError.value='' }
  catch (err) { modalError.value=err.message; toast(err.message) }
}
function saveParticipant(person) {
  const index=state.participants.findIndex(item=>item.id===person.id)
  if (index<0) state.participants.push(person)
  else state.participants.splice(index,1,person)
}
function removeParticipant(key) {
  if (state.active?.participantId===key || state.results.some(run=>run.participantId===key)) return
  state.participants=state.participants.filter(person=>person.id!==key)
}
function saveTrainingTemplate(template) {
  state.trainingTemplates.push({id:id(),...trainingTemplate(template)})
  toast('تم حفظ القالب')
}
function saveTraining({title,target,questions}) {
  let destination=state.libraries.find(item=>item.id===target)
  if (!destination) {
    destination={id:id(),name:title,description:'',color:accents[0],icon:'calculator',image:'',questions:[],updated:Date.now()}
    state.libraries.push(destination)
    destination=state.libraries.at(-1)
  }
  destination.questions.push(...copy(questions))
  destination.updated=Date.now()
  openLibrary(destination.id)
  toast('تم حفظ التدريب')
}
function startTraining({title,questions}) {
  configure([],null,false,{title,questions})
  setup.value.mode='practice'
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
  state.libraryTrash.push(item)
  state.libraries=state.libraries.filter(l=>l.id!==item.id)
  if (['questions','sections'].includes(page.value)) go('libraries')
}
function restoreLibrary(item) {
  state.libraries.push(item)
  state.libraryTrash=state.libraryTrash.filter(library=>library.id!==item.id)
  toast('تم استرجاع المكتبة')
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
function editQuestion(q,section) { editorSection.value=section; editor.value=q || null; editorKey.value++; showModal('question') }
function saveQuestion(q,again) {
  const index=library.value.questions.findIndex(x=>x.id===q.id)
  if (index<0) library.value.questions.push(editorSection.value===undefined ? assignMathFolder(q) : {...q,sectionId:editorSection.value})
  else library.value.questions.splice(index,1,assignMathFolder({...q,sectionId:library.value.questions[index].sectionId},library.value.questions[index]))
  changed()
  if (!again) close(true)
  toast('تم حفظ السؤال')
}
function changed() { library.value.updated=Date.now() }
function addQuestions(questions) { library.value.questions.push(...questions.map(q=>assignMathFolder(q))); changed(); close(); toast('تمت إضافة الأسئلة') }
function duplicateQuestion(q,i) { library.value.questions.splice(i+1,0,assignMathFolder({...copy(q),id:id()},q)); changed() }
function deleteQuestions(ids) {
  if (!confirm('حذف '+ids.length+' من الأسئلة المحددة؟')) return
  library.value.questionTrash=[...(library.value.questionTrash || []),...library.value.questions.filter(q=>ids.includes(q.id))]
  library.value.questions=library.value.questions.filter(q=>!ids.includes(q.id))
  selected.value=selected.value.filter(key=>!ids.includes(key)); changed()
}
function restoreQuestion(question) {
  const existing=librarySections(library.value).some(section=>section.id===question.sectionId)
  library.value.questions.push(question.sectionId && !existing ? {...question,sectionId:''} : question)
  library.value.questionTrash=library.value.questionTrash.filter(item=>item.id!==question.id)
  changed()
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
  const moving=library.value.questions.filter(q=>selected.value.includes(q.id))
  target.questions.push(...moving.map(q=>({...q,id:copyingQuestions.value?id():q.id,sectionId:''})))
  if (!copyingQuestions.value) library.value.questions=library.value.questions.filter(q=>!selected.value.includes(q.id))
  target.updated=Date.now(); changed(); selected.value=[]; close()
}
function configure(ids=[],retry=null,wrong=false,subset=null) {
  setupError.value=participantError.value=''
  const questions=retry?.questions.filter((_,i)=>!wrong || retry.rows[i].state==='wrong')
  const previousTime=retry?.minutes ? Math.round(retry.minutes*60) : 0
  setup.value={mode:wrong ? 'errors' : retry?.mode || 'normal', ...timeFields(previousTime), immediate:false, participantId:retry?.participantId || '', name:retry?.name || '',image:retry?.avatar || '',ids:retry?.libraries || ids, size:'all', custom:1,
    level:retry?.level || '', levelInfo:!wrong ? cleanLevelInfo(retry?.levelInfo) : null, questionType:'', mathSelection:{}, exact:{},
    options:{...state.settings,shuffle:retry?.options?.shuffle ?? state.settings.shuffle,
      shuffleOptions:retry?.options?.shuffleOptions ?? state.settings.shuffleOptions},
    retry:retry?{title:retry.title,questions,sourceId:retry.id}:null,subset}
  page.value='setup'
}
function applyLevel(key) {
  const form=setup.value
  const item=activeLevels.value.find(level=>level.id===key)
  form.levelInfo=cleanLevelInfo(item)
  if (!item) return
  Object.assign(form,{
    ...timeFields(item.time), level:'', mode:'normal',
    ids:[...item.ids],exact:copy(item.exact),mathSelection:copy(item.mathSelection),
    questionType:item.questionType,size:item.count==='all' ? 'all' : 'custom',custom:item.count==='all' ? 1 : item.count,
    options:{...form.options,shuffle:item.shuffle,shuffleOptions:item.shuffleOptions}
  })
}
function startLevel(level) {
  configure()
  applyLevel(level.id)
}
function saveLevel(level) {
  const index=state.levels.findIndex(item=>item.id===level.id)
  if (index<0) state.levels.push(level)
  else state.levels[index]=level
}
function moveLevel(key,direction) {
  const from=activeLevels.value.findIndex(level=>level.id===key)
  const other=activeLevels.value[from+direction]
  if (from<0 || !other) return
  const original=state.levels.findIndex(level=>level.id===key)
  const target=state.levels.indexOf(other)
  const reordered=[...state.levels]
  ;[reordered[original],reordered[target]]=[reordered[target],reordered[original]]
  state.levels=reordered
}
function setLevelStatus(key,status) {
  const level=state.levels.find(item=>item.id===key)
  if (level) level.status=status
}
function chooseParticipant(item) {
  setup.value.participantId=item.id
  setup.value.name=item.name
  setup.value.image=item.avatar || ''
}
function begin() {
  const form=setup.value
  const limit=requestedCount.value
  const total=totalTime.value
  if (!form.name?.trim()) {
    participantError.value='اختر متسابقًا محفوظًا أو أضف اسم متسابق جديد.'
    nextTick(()=>document.getElementById('setup-participant')?.focus())
    return
  }
  if (setupRequirement.value) return
  if (!Number.isInteger(limit) || limit<1 || limit>available.value.length) {
    setupError.value='راجع عدد الأسئلة قبل البدء.'
    return
  }
  if (!validTestSeconds(total) || (form.mode==='speed' && (total<10 || total>maxSpeedSeconds))) {
    setupError.value=form.mode==='speed' ? 'حدّد لتحدي السرعة وقتًا من ١٠ ثوانٍ إلى ساعة.' : 'راجع دقائق وثواني المدة الإجمالية، أو اختر «بدون وقت».'
    return
  }
  if (state.active && !confirm('استبدال الاختبار الجاري؟')) return
  const title=form.retry?.title || form.subset?.title || form.ids.map(key=>state.libraries.find(l=>l.id===key)?.name).filter(Boolean).join(' + ')
  const saved=state.participants.find(person=>person.id===form.participantId)
  const name=saved?.name || form.name.trim().replace(/\s+/gu,' ')
  const avatar=saved ? saved.avatar : form.image || ''
  const participantId=saved?.id || id()
  if (!saved) state.participants.push({id:participantId,name,avatar,archived:false})
  const practice=['practice','errors'].includes(form.mode)
  const options={...form.options}
  if (practice) Object.assign(options,{map:false,mark:false})
  const libraryId=form.ids.length===1 ? form.ids[0] : undefined
  const questions=available.value.map(q=>({
    ...q,libraryId:q.libraryId || libraryId,difficulty:questionLevel(q,libraryId) || form.level || undefined
  }))
  state.active=createRun({name,avatar,libraries:[...form.ids],title,questions,options,limit,minutes:total/60})
  Object.assign(state.active,{participantId,mode:form.mode,level:form.level,levelInfo:form.levelInfo,streamlined:true,
    immediate:practice && form.immediate,retryOf:form.retry?.sourceId || ''})
  now.value=Date.now(); go('quiz')
}
function answer(value) {
  const run=state.active
  if (!run || modal.value || page.value!=='quiz' || handleDeadline()) return
  const q=run.questions[run.pos]
  if (!run.locked[q.id]) run.answers[q.id]=value
}
function move(index) {
  const run=state.active
  if (!run || modal.value || page.value!=='quiz' || handleDeadline()) return
  const q=run.questions[run.pos]
  if (!run.options.edit && answered(run.answers[q.id],q)) run.locked[q.id]=true
  advanceQuestionClock(run,index); audio.ui('transition')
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
  if (!previous) { captureReward(graded); state.results.unshift(graded) }
  state.active=null; close(); if (!previous) finishSound(graded,true); showResult(run.id,!previous)
}
function requestSubmit(automatic=false) {
  if (!state.active || (modal.value && modal.value!=='exit') || page.value!=='quiz' || handleDeadline()) return
  const run=state.active
  if (!automatic && run.questions.some(q=>!answered(run.answers[q.id],q))) {
    if (!confirm('بقيت أسئلة بلا إجابة. هل تريد إنهاء الاختبار الآن؟') || handleDeadline()) return
  }
  submit()
}
function captureReward(graded) {
  graded.reward=state.settings.reward
  graded.rewardText=state.settings.rewardText
  if (graded.reward==='wheel') {
    graded.wheel=resultWheel({},state.settings)
  } else delete graded.wheel
}
async function spinReward(key) {
  const graded=result.value
  const mode=graded?.reward || state.settings.reward
  if (!graded || graded.id!==key || mode!=='wheel' || savingReward.value || graded.wheelWinner!=null ||
    feedbackTier(summary(graded))!=='perfect') return

  savingReward.value=key
  const previousMode=graded.reward
  const previousWheel=graded.wheel
  graded.reward='wheel'
  graded.wheel=resultWheel(graded,state.settings)
  graded.wheelWinner=drawWheelPrize(graded.wheel)
  // Let the queued snapshot capture the prize before displaying it.
  await Promise.resolve()
  if (!await writing) {
    graded.reward=previousMode
    graded.wheel=previousWheel
    delete graded.wheelWinner
  }
  savingReward.value=''
}
function showResult(key,animate=false) { freshResult.value=animate?key:''; resultId.value=key; go('result') }
function manualGrade(index,correct) {
  const graded=result.value
  if (!graded || graded.wheelWinner!=null || savingReward.value || !graded.questions[index]?.manual) return
  const previous=graded.rows[index]
  const next={state:correct?'correct':'wrong',points:correct?graded.questions[index].points:0}
  if (previous.state===next.state) return
  const pending=summary(graded).pending
  graded.gradeHistory=[...(graded.gradeHistory || []),{questionId:graded.questions[index].id,previous:previous.state,next:next.state,at:Date.now()}]
  graded.rows[index]=next
  if (pending && !summary(graded).pending) {
    captureReward(graded)
    freshResult.value=graded.id
    finishSound(graded)
  }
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
    if (!uniqueIds(raw.libraries) || !uniqueIds(raw.results) || raw.libraries.some(l=>!uniqueIds(l.questions))) throw new Error('معرّفات المكتبات أو الأسئلة تالفة.')
    const deleted=raw.libraryTrash ?? []
    if (!uniqueIds(deleted) || !uniqueIds([...raw.libraries,...deleted]) || deleted.some(l=>!uniqueIds(l.questions))) {
      throw new Error('سلة المكتبات تحتوي على معرّفات مكررة أو بيانات غير صالحة.')
    }
    const restoreLibraryData=l=>{
      const source=l.id===mathLibraryId ? {...l,questions:l.questions.map(q=>({...q,folder:questionFolder(q)}))} : l
      return {...importLibrary(source,{preserveIds:true}),id:l.id,updated:validTimestamp(l.updated)?l.updated:Date.now()}
    }
    const libraries=raw.libraries.map(restoreLibraryData)
    const libraryTrash=deleted.map(restoreLibraryData)
    const validateRun=(run,completed)=>{
      if (typeof run?.id!=='string' || typeof run.name!=='string' || typeof run.title!=='string' || !Array.isArray(run.libraries) ||
        !Array.isArray(run.questions) || !run.questions.length || !uniqueIds(run.questions) || !run.answers ||
        !Object.values(run.answers).every(x=>typeof x==='string') || !Array.isArray(run.marked) || !run.locked ||
        !validTimestamp(run.started) || !validTimestamp(run.deadline) || !Number.isInteger(run.pos) || run.pos<0 || run.pos>=run.questions.length ||
        (completed && (!validTimestamp(run.ended) || !Number.isFinite(run.elapsed) || !Array.isArray(run.rows) ||
          run.rows.length!==run.questions.length || run.rows.some((row,i)=>!['correct','wrong','blank','pending'].includes(row?.state) || !Number.isFinite(row.points) || row.points<0 || row.points>run.questions[i].points)))) throw new Error('بيانات أحد الاختبارات تالفة.')
      const normalized=importLibrary({name:'نسخة',questions:run.questions}).questions
      const answers={},questions=normalized.map((q,i)=>{
        const original=run.questions[i],value=run.answers[original.id]
        if(value) answers[original.id]=q.type==='text'?value:q.options[original.options.findIndex(o=>o.id===value)]?.id || ''
        return {...q,id:original.id}
      })
      const seconds=Number.isInteger(run.seconds) && run.seconds>=1 && run.seconds<=90 ? run.seconds : 0
      const questionTime=Object.fromEntries(questions.flatMap(q=>{
        const value=run.questionTime?.[q.id]
        return Number.isFinite(value) && value>=0 && value<=seconds*1000?[[q.id,value]]:[]
      }))
      const expired=Object.fromEntries(questions.filter(q=>run.expired?.[q.id]===true).map(q=>[q.id,true]))
      const reward=['confetti','wheel','stars','none'].includes(run.reward)?run.reward:undefined
      const rewardText=typeof run.rewardText==='string'?run.rewardText.slice(0,120):undefined
      const wheel=completed && run.wheel && reward==='wheel' ? wheelOptions(run.wheel) : undefined
      const wheelWinner=Number.isInteger(run.wheelWinner) && wheel?.[run.wheelWinner]?.chance>0 ? run.wheelWinner : undefined
      const gradeHistory=Array.isArray(run.gradeHistory) ? run.gradeHistory.filter(change=>
        validTimestamp(change?.at) &&
        ['pending','correct','wrong','blank'].includes(change.previous) && ['correct','wrong'].includes(change.next)) : []
      return {...run,questions,answers,reward,rewardText,wheel,wheelWinner,gradeHistory,levelInfo:cleanLevelInfo(run.levelInfo),avatar:safeImage(run.avatar),options:normalizeRunOptions(run),
        seconds,questionTime,expired,questionDeadline:seconds && Number.isFinite(run.questionDeadline)?Math.max(0,run.questionDeadline):0}
    }
    const results=raw.results.map(r=>validateRun(r,true))
    const active=raw.active?validateRun(raw.active,false):null
    const profiles=(Array.isArray(raw.participants) ? raw.participants : []).filter(item=>item && typeof item.name==='string')
      .map(item=>({...item,avatar:safeImage(item.avatar)}))
    if (!uniqueIds(profiles.filter(item=>item.id!=null))) throw new Error('تحتوي النسخة على معرّفات متسابقين مكررة أو تالفة.')
    const templates=raw.trainingTemplates ?? []
    if (!uniqueIds(templates)) throw new Error('تحتوي النسخة على قوالب بمعرّفات غير صالحة.')
    const trainingTemplates=templates.map(item=>({id:item.id,...trainingTemplate(item)}))
    const levels=raw.levels ?? []
    if (!uniqueIds(levels) || levels.some(level=>!cleanLevel(level))) throw new Error('تحتوي النسخة على مستويات غير صالحة.')
    backup.value={libraries,libraryTrash,trainingTemplates,levels:levels.map(cleanLevel),...migrateParticipants({participants:profiles,results,active}),settings:cleanSettings(raw.settings)}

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
  settings.reward=['confetti','wheel','stars','none'].includes(input?.reward)
    ? input.reward : input?.celebrate===false ? 'none' : 'confetti'
  settings.rewardText=settings.rewardText.slice(0,120)
  settings.wheelSecond=settings.wheelSecond.slice(0,120)
  settings.wheelPrizes=Array.isArray(settings.wheelPrizes) && settings.wheelPrizes.length>=2 ? wheelOptions(settings.wheelPrizes) : null
  settings.wheelChance=cleanWheelChance(settings.wheelChance)
  Object.assign(settings,numericPreferences(input || {}))
  Object.assign(settings,audioSettings(input))
  return settings
}
function normalizeRunOptions(run) {
  return cleanSettings(run.options)
}
function restore() {
  const data=backup.value
  if (restoreMode.value==='replace') {
    if (!confirm('استبدال جميع البيانات الحالية بالنسخة الاحتياطية؟')) return
    Object.assign(state,data)
  } else {
    for (const key of ['libraries','results','trainingTemplates','levels']) {
      const existing=new Set((key==='libraries' ? [...state.libraries,...state.libraryTrash] : state[key]).map(item=>item.id))
      state[key].push(...data[key].filter(item=>{if(existing.has(item.id)) return false;existing.add(item.id);return true}))
    }
    const knownLibraries=new Set([...state.libraries,...state.libraryTrash].map(item=>item.id))
    state.libraryTrash.push(...data.libraryTrash.filter(item=>!knownLibraries.has(item.id)))
    state.participants=mergeParticipants(data.participants,state.participants)
    state.active ||= data.active
  }
  close(); toast('تم استيراد النسخة الاحتياطية')
}
function handleDeadline(time=Date.now()) {
  const run=state.active
  if (!run) return false
  if (run.deadline && time>=run.deadline) { submit(); return true }
  const next=expireQuestion(run,time)
  if (next===null) return false
  if (next==='finish') submit()
  else { advanceQuestionClock(run,next,time); audio.ui('transition') }
  return true
}
function tick() {
  now.value=Date.now()
  handleDeadline(now.value)
}
function notifyUpdate() { updateReady.value=true }
function reloadUpdate() {
  if (!saving.value && (!state.active || state.active.options.autosave) && allowClose()) window.location.reload()
}
function warnUnsaved(event) {
  if (saving.value || questionEditor.value?.dirty()) {
    event.preventDefault()
    event.returnValue=''
  }
}
const syncSystem = event => darkSystem.value=event.matches
watch(theme,value=>document.documentElement.dataset.theme=value,{immediate:true})
watch(currentPalette, styles=>{
  const root=document.documentElement.style
  for (const property of ['--bg','--card','--field','--border','--accent','--control-accent','--accent-text','--hero','--hero-accent','--primary-ink']) {
    if (styles[property]) root.setProperty(property,styles[property])
    else root.removeProperty(property)
  }
},{immediate:true})
watch(()=>state.settings.font,value=>document.documentElement.style.fontSize=value+'%',{immediate:true})
async function initialize() {
  let data=await load()
  if (data?.starterVersion===starterVersion && data.participantVersion===1) return data
  const existing=data?.libraries || []
  const starters=freshLibraries().filter(starter=>!existing.some(item=>item.id===starter.id))
  const results=data?.results || []
  const active=data?.active || null
  const migrated={
    ...data,starterVersion, participantVersion:1, libraries:[...existing,...starters],
    ...migrateParticipants({results,active,participants:data?.participants}),
    settings:cleanSettings(data?.settings)
  }
  try { return {...migrated,revision:await save(migrated,data?.revision || 0)} }
  catch (error) {
    if (error?.code!=='STORAGE_CONFLICT') throw error
    data=await load()
    if (data?.starterVersion!==starterVersion || data.participantVersion!==1) throw error
    return data
  }
}
onMounted(async()=>{
  system.addEventListener('change',syncSystem)
  document.addEventListener('visibilitychange',audioVisibility)
  window.addEventListener('pagehide',audio.interrupt)
  window.addEventListener('lammit-update',notifyUpdate)
  window.addEventListener('beforeunload',warnUnsaved)
  try {
    const stored=await initialize()
    revision=stored.revision || 0
    state.libraries=stored.libraries
    state.libraryTrash=stored.libraryTrash || []
    state.trainingTemplates=stored.trainingTemplates || []
    state.levels=(stored.levels || []).map(cleanLevel).filter(Boolean)
    state.results=stored.results
    state.participants=stored.participants || []
    state.active=stored.active ? {...stored.active,options:normalizeRunOptions(stored.active)} : null
    state.settings=cleanSettings(stored.settings)
  } catch { storageError.value='تعذّرت قراءة البيانات المحلية.' }
  ready.value=true
  tick()
  if (page.value==='home') pauseQuestionClock(state.active)
  interval=setInterval(tick,250)
})
onUnmounted(()=>{clearInterval(interval);clearTimeout(toastTimer);system.removeEventListener('change',syncSystem);document.removeEventListener('visibilitychange',audioVisibility);window.removeEventListener('pagehide',audio.interrupt);window.removeEventListener('lammit-update',notifyUpdate);window.removeEventListener('beforeunload',warnUnsaved);audio.dispose()})
</script>

<template>
  <div class="app" :class="{'no-motion':!state.settings.motion}"
    @keydown.capture="audioInteraction" @touchend.capture.passive="audioInteraction" @click.capture="audioInteraction" @change="audioInteraction">
    <header class="topbar">
      <div class="shell header-inner" :class="{'in-quiz':testing}">
        <button class="brand" aria-label="المسابقات، الرئيسية" @click="testing?showModal('exit'):go('home')"><img class="brand-icon" :src="brandIcon" alt=""><span>المسابقات</span></button>
        <nav v-if="!testing" aria-label="التنقل الرئيسي"><button v-for="n in nav" :key="n.key" :class="{active:page===n.key || n.key==='libraries' && ['questions','sections'].includes(page)}" :aria-current="page===n.key?'page':undefined" @click="go(n.key)"><component :is="n.icon" :size="17"/>{{n.label}}</button></nav>
        <button class="theme-button" :aria-label="'الثيم الحالي: '+themeLabels[theme]+'، التبديل إلى '+themeLabels[nextTheme(theme)]" @click="state.settings.theme=nextTheme(theme)">
          <component :is="themeIcons[theme]" :size="18"/><span>{{themeLabels[theme]}}</span>
        </button>
      </div>
    </header>
    <main class="shell main">
      <div v-if="updateReady && !testing" class="panel row wrap between" role="status">
        <span>{{state.active && !state.active.options.autosave ? 'يتوفر تحديث. أنهِ الاختبار قبل تحميله.' : 'يتوفر تحديث للموقع.'}}</span><button :disabled="saving || Boolean(state.active && !state.active.options.autosave)" @click="reloadUpdate">تحميل التحديث</button>
      </div>
      <p v-if="storageError" class="panel error" role="alert">{{storageError}}</p>
      <Transition name="page-content" mode="out-in" @enter="scrollPageTop">
      <div :key="page" class="page-stage">
      <div v-if="!ready" class="loading" role="status">جارٍ تحميل بياناتك…</div>
      <HomeDashboard v-else-if="page==='home'" :libraries="state.libraries" :results="state.results"
        :participants="state.participants" :active="state.active" @start="configure()" @libraries="go('libraries')"
        @resume="go('quiz')" @open-library="openLibrary" @result="showResult($event)"
        @history="go('history')" @levels="go('levels')" @practice="configure();setup.mode='practice'" @custom="go('training')" @people="go('participants')" @create-library="editLibrary()"/>

      <ParticipantsView v-else-if="page==='participants'" :participants="state.participants" :libraries="state.libraries"
        :results="state.results" :active="state.active" @save="saveParticipant" @remove="removeParticipant"
        @open-result="showResult" @train-errors="run=>configure([],run,true)"/>

      <TrainingBuilder v-else-if="page==='training'" :libraries="state.libraries" :templates="state.trainingTemplates"
        @save-template="saveTrainingTemplate" @delete-template="key=>state.trainingTemplates=state.trainingTemplates.filter(item=>item.id!==key)"
        @save="saveTraining" @start="startTraining"/>

      <template v-else-if="page==='libraries'">
        <div class="page-title row between wrap"><div><h1>مكتباتي</h1><p class="muted">أنشئ مكتباتك الخاصة ونظّم أسئلتك.</p></div><div class="row wrap"><button @click="go('training')">إنشاء تدريب مخصص</button><label class="button"><Upload :size="17"/> استيراد مكتبة <input class="sr-only" type="file" accept=".json" @change="importLibraries"></label><button class="primary" @click="editLibrary()"><Plus :size="17"/> إنشاء مكتبة</button></div></div>
        <div v-if="state.libraries.length" class="toolbar row wrap"><label class="search grow"><Search :size="18"/><input v-model="libSearch" aria-label="بحث عن مكتبة" placeholder="بحث عن مكتبة"></label><label class="inline">الترتيب<select v-model="libSort"><option value="new">آخر تعديل</option><option value="name">الاسم</option><option value="size">عدد الأسئلة</option></select></label></div>
        <div v-if="!filteredLibraries.length" class="empty panel"><span class="empty-art"><BookOpenText :size="35"/></span><h2>{{state.libraries.length?'لا توجد نتائج':'لا توجد مكتبات بعد'}}</h2><button v-if="!state.libraries.length" class="primary" @click="editLibrary()"><Plus :size="17"/> أنشئ مكتبتك الأولى</button></div>
        <details v-if="state.libraryTrash.length" class="panel">
          <summary>سلة المكتبات · {{state.libraryTrash.length}}</summary>
          <div v-for="item in state.libraryTrash" :key="item.id" class="row wrap between"><span>{{item.name}}</span><button @click="restoreLibrary(item)">استرجاع المكتبة</button></div>
        </details>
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
        <div class="toolbar row wrap"><button @click="go('sections')">إدارة الأقسام</button><label class="search grow"><Search :size="18"/><input v-model="questionSearch" aria-label="بحث في الأسئلة" placeholder="بحث في الأسئلة"></label><label class="inline">نوع السؤال<select v-model="questionType"><option value="">الكل</option><option v-for="(label,key) in labels" :key="key" :value="key">{{label}}</option></select></label></div>
        <div class="row wrap toolbar">
          <label>مستوى السؤال
            <select v-model="questionDifficulty">
              <option value="">كل المستويات</option>
              <option v-for="(label,value) in quizLevels" :key="value" :value="value">{{label}}</option>
            </select>
          </label>
          <label>تصنيف أو وسم<input v-model="questionTag"></label>
          <button v-if="!exploreMath && filteredQuestions.length" @click="selected=[...new Set([...selected,...filteredQuestions.map(item=>item.q.id)])]">تحديد النتائج المعروضة</button>
        </div>
        <details v-if="library.questionTrash?.length" class="panel">
          <summary>سلة الأسئلة · {{library.questionTrash.length}}</summary>
          <div v-for="q in library.questionTrash" :key="q.id" class="row wrap between"><span>{{q.text}}</span><button @click="restoreQuestion(q)">استرجاع السؤال</button></div>
        </details>
        <div v-if="selected.length" class="panel row wrap"><strong>{{selected.length}} محدد</strong><button :disabled="state.libraries.length<2" @click="copyingQuestions=false;moveTo='';showModal('move')">نقل إلى مكتبة أخرى</button><button :disabled="state.libraries.length<2" @click="copyingQuestions=true;moveTo='';showModal('move')">نسخ إلى مكتبة أخرى</button><button @click="deleteQuestions(selected)">حذف المحدد</button></div>
        <Transition name="folder-content" mode="out-in">
          <MathFolders v-if="exploreMath" :key="mathOperation || 'operations'" :questions="library.questions" :operation="mathOperation"
            @open-operation="setMathFolder($event)" @open-number="setMathFolder(mathOperation,$event)"/>
          <div v-else :key="'rows-'+mathOperation+mathNumber">
        <div v-if="!filteredQuestions.length" class="empty panel"><span class="empty-art"><FileQuestion :size="35"/></span><h2>{{library.questions.length?'لا توجد نتائج':'المكتبة فارغة'}}</h2><p v-if="!library.questions.length">أضف سؤالًا يدويًا أو استورد مجموعة أسئلة.</p></div>
        <GeneralQuestionTable v-if="library.id===generalLibraryId && filteredQuestions.length" :rows="filteredQuestions"
          :total="library.questions.length" v-model:selected="selected" @edit="editQuestion" @duplicate="duplicateQuestion"
          @remove="deleteQuestions([$event])" @reorder="reorder"/>
        <div v-else class="stack" :class="{'math-question-grid':isMath && mathNumber}">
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

      <section v-else-if="page==='sections' && library" class="panel stack">
        <div class="row between wrap"><h1>أقسام {{library.name}}</h1><button @click="go('questions')">إدارة الأسئلة</button></div>
        <LibrarySections :library="library" @change="patch=>{Object.assign(library,patch);changed()}"
          @start="questions=>configure([library.id],null,false,{title:library.name,questions})"
          @add="section=>editQuestion(null,section)" @edit="editQuestion"/>
      </section>

      <LevelsView v-else-if="page==='levels'" :levels="state.levels" :libraries="state.libraries" :sequential="state.settings.sequentialLevels"
        @save="saveLevel" @move="moveLevel" @status="setLevelStatus" @start="startLevel" @sequential="state.settings.sequentialLevels=$event"/>

      <template v-else-if="page==='setup' && setup">
        <div class="page-title"><h1>إعداد الاختبار</h1></div>
        <div v-if="state.active" class="panel row between wrap"><strong>لديك اختبار غير مكتمل</strong><button @click="go('quiz')">استكمال الاختبار</button></div>
        <form class="stack quiz-setup" novalidate @submit.prevent="begin">
          <section id="setup-participant" class="panel stack" tabindex="-1" aria-labelledby="setup-participant-title">
            <h2 id="setup-participant-title">١. المتسابق</h2>
            <ParticipantPicker :form="setup" :participants="participants" @choose="chooseParticipant"/>
            <p v-if="participantError" class="error" role="alert">{{participantError}}</p>
          </section>

          <section class="panel stack">
            <div class="row wrap between">
              <h2>٢. المستوى</h2>
              <button type="button" class="text-button" @click="go('levels')"><Layers :size="17"/> إدارة المستويات</button>
            </div>
            <label v-if="!setup.retry && !setup.subset">المستوى المحفوظ
              <select :value="setup.levelInfo?.id || ''" @change="applyLevel($event.target.value)">
                <option value="">اختبار مخصص</option>
                <option v-for="level in activeLevels" :key="level.id" :value="level.id">{{level.name}}{{setupPasses.has(level.id)?' · مجتاز':''}}</option>
              </select>
            </label>
            <p v-else>{{setup.levelInfo?.name || 'اختبار مخصص'}}</p>
            <p v-if="setupRequirement" class="error" role="status">اجتياز «{{setupRequirement.name}}» مطلوب لهذا المتسابق قبل بدء هذا المستوى.</p>
            <p v-else-if="setup.levelInfo" class="muted">الاجتياز من {{setup.levelInfo.pass}}٪. التعديلات هنا تخص هذه المحاولة.</p>
          </section>

          <section class="panel stack">
            <h2>٣. المكتبات والمسائل</h2>
            <QuizQuestionPicker :libraries="state.libraries" :form="setup" :available="available.length"/>
          </section>

          <QuizTiming :form="setup" :available="available.length" :time="totalTime" step-heading/>

          <details class="panel setup-advanced">
            <summary>خيارات متقدمة</summary>
            <div class="setup-format">
              <label>وضع الاختبار
                <select v-model="setup.mode" :disabled="Boolean(setup.levelInfo)">
                  <option value="normal">الاختبار العادي</option><option value="practice">التدريب السريع</option>
                  <option v-if="setup.retry && setup.mode==='errors'" value="errors">تدريب الأخطاء</option>
                  <option value="speed">تحدي السرعة</option>
                </select>
              </label>
              <label v-if="!setup.levelInfo">صعوبة الأسئلة
                <select v-model="setup.level">
                  <option value="">كل المستويات</option>
                  <option v-for="(label,value) in quizLevels" :key="value" :value="value">{{label}}</option>
                </select>
              </label>
            </div>
            <label class="check"><input v-model="setup.options.shuffle" type="checkbox">خلط الأسئلة</label>
            <label class="check"><input v-model="setup.options.shuffleOptions" type="checkbox">خلط الخيارات</label>
            <label v-if="['practice','errors'].includes(setup.mode)" class="check"><input v-model="setup.immediate" type="checkbox">تصحيح فوري في التدريب</label>
          </details>

          <div class="panel stack setup-summary">
            <h2>٥. ملخص الاختبار</h2>
            <div class="row wrap between">
              <p v-if="setupError" class="error" role="alert">{{setupError}}</p>
              <p v-else-if="requestedCount>0"><strong>{{requestedCount}} سؤال محدد</strong> · <span class="muted">{{totalTime>0?'الوقت الإجمالي':'بدون مؤقت'}} <bdi v-if="totalTime>0">{{duration(totalTime)}}</bdi></span></p>
              <p v-else class="muted">{{available.length?'حدّد عدد الأسئلة التي تريدها.':'اختر مكتبة فيها أسئلة متاحة للبدء.'}}</p>
              <button class="primary" :disabled="!available.length || Boolean(setupRequirement)" type="submit"><Play :size="17"/> ابدأ الاختبار</button>
            </div>
          </div>
        </form>
      </template>

      <Quiz v-else-if="page==='quiz' && state.active" :run="state.active" :now="now" :blocked="Boolean(modal)" @answer="answer" @keyboard="mode=>state.active.options.numericKeyboard=mode" @move="move" @mark="mark" @submit="requestSubmit" @exit="showModal('exit')"/>
      <Result v-else-if="page==='result' && result" :result="result" :settings="state.settings" :fresh="freshResult===result.id"
        :saving-reward="savingReward===result.id" @spin="spinReward" @retry="configure([],result,$event)" @go="go" @grade="manualGrade" @layout="state.settings.reviewLayout=$event"/>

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
        :narration-available="narrationAvailable" :female-available="femaleAvailable" :effect-availability="effectAvailability"
        @preview="previewFeedback" @reset-audio="resetAudio">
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

    <footer class="shell footer"><span class="row"><Brain :size="17"/> المسابقات</span><span v-if="saving" role="status">جارٍ حفظ البيانات…</span><span class="footer-credit">المطور حسن</span></footer>
    <div v-if="notice" class="toast" role="status">{{notice}}</div>
    <dialog ref="dialog" class="dialog" @cancel="event=>{if(!allowClose()) event.preventDefault()}" @close="modal=''">
      <div class="row between dialog-heading"><h2>{{{library:libraryForm?.id && state.libraries.some(l=>l.id===libraryForm.id)?'تعديل المكتبة':'إنشاء مكتبة', question:editor?'تعديل السؤال':'إضافة سؤال',bulk:'إضافة جماعية',move:copyingQuestions?'نسخ الأسئلة':'نقل الأسئلة',exit:'الخروج من الاختبار',backup:'استيراد النسخة الاحتياطية'}[modal]}}</h2><button aria-label="إغلاق" @click="close"><X :size="20"/></button></div>
      <form v-if="modal==='library' && libraryForm" class="stack" @submit.prevent="saveLibrary">
        <label>اسم المكتبة<input v-model="libraryForm.name" required autofocus maxlength="100"></label><label>الوصف (اختياري)<textarea v-model="libraryForm.description" rows="2"/></label>
        <LibraryIconPicker v-model="libraryForm.icon" :color="libraryForm.color"/>
        <label>لون المكتبة<input v-model="libraryForm.color" type="color"></label>
        <label>صورة المكتبة (اختياري)<input type="file" accept="image/*" @change="attach($event,libraryForm)"></label><div v-if="libraryForm.image" class="row"><img class="attachment" :src="libraryForm.image" alt="صورة المكتبة"><button type="button" @click="libraryForm.image=''">إزالة الصورة</button></div>
        <p v-if="modalError" class="error">{{modalError}}</p><button class="primary" type="submit">حفظ المكتبة</button>
      </form>
      <QuestionEditor v-if="modal==='question'" ref="questionEditor" :key="editorKey" :initial="editor" @save="saveQuestion" @close="close"/>
      <BulkImport v-if="modal==='bulk'" :existing="library.questions" @import="addQuestions"/>
      <form v-if="modal==='move'" class="stack" @submit.prevent="moveQuestions"><label>المكتبة الوجهة<select v-model="moveTo" required><option value="" disabled>اختر مكتبة</option><option v-for="l in state.libraries.filter(l=>l.id!==libId)" :key="l.id" :value="l.id">{{l.name}}</option></select></label><button class="primary" type="submit">{{copyingQuestions?'تأكيد النسخ':'تأكيد النقل'}}</button></form>
      <div v-if="modal==='exit' && state.active" class="stack"><p>{{state.active.options.autosave?'يمكنك استكمال الاختبار من الرئيسية.'+(state.active.seconds?' سيتوقف مؤقت السؤال عند الخروج.':state.active.deadline?' سيستمر المؤقت الإجمالي.':''):'الحفظ التلقائي متوقف. ستُفقد المحاولة إذا أغلقت الصفحة.'}}</p><div class="row wrap"><button class="primary" @click="close();go('home')">الخروج إلى الرئيسية</button><button @click="close">متابعة الاختبار</button><button @click="requestSubmit()">عرض النتيجة الحالية</button></div></div>
      <div v-if="modal==='backup'" class="stack"><p>{{backup.libraries.length}} مكتبة · {{backup.results.length}} نتيجة</p><label class="check"><input v-model="restoreMode" type="radio" value="merge">دمج البيانات مع الاحتفاظ بالإعدادات الحالية</label><label class="check"><input v-model="restoreMode" type="radio" value="replace">استبدال البيانات والإعدادات</label><button class="primary" @click="restore">تأكيد الاستيراد</button></div>
    </dialog>
  </div>
</template>
