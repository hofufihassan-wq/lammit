<script setup>
import { ref, watch } from 'vue'
import { generateTraining, manualTraining, trainingOperations, trainingTemplate } from './training'
import { arithmeticParts, calculateExercise, equivalentNumbers } from './numeric'
import TrainingOperands from './TrainingOperands.vue'

const props=defineProps({libraries:Array,templates:Array})
const emit=defineEmits(['save','start','save-template','delete-template'])
const initial=trainingTemplate()
const mode=ref(initial.mode)
const manual=ref(initial.manual)
const manualInput=ref(null)
const symbolsOpen=ref(false)
const options=ref(initial.options)
const templateId=ref('')
function applyTemplate() {
  const saved=props.templates.find(item=>item.id===templateId.value)
  if (!saved) return
  const form=trainingTemplate(saved)
  mode.value=form.mode
  manual.value=form.manual
  options.value=form.options
  title.value=form.title
  preview.value=[]
  error.value=''
}
const preview=ref([])
const error=ref('')
const title=ref('تدريب مخصص')
const target=ref('')
watch([mode,manual,options],()=>{
  if (preview.value.length) {
    preview.value=[]
    error.value='تغيّرت الإعدادات. اعرض معاينة جديدة قبل البدء أو الحفظ.'
  }
},{deep:true,flush:'sync'})
function insertSymbol(symbol) {
  const input=manualInput.value
  if (!input) return
  const start=input.selectionStart
  const end=input.selectionEnd
  input.setRangeText(symbol==='delete' ? '' : symbol,symbol==='delete' && start===end ? Math.max(0,start-1) : start,end,'end')
  manual.value=input.value
  input.focus({preventScroll:true})
}
function refreshResult(q) {
  const answer=calculateExercise(arithmeticParts(q.text))
  q.accepted[0]=answer ?? ''
  q.numeric=answer?.includes('/') ? 'fraction' : 'integer'
}
function checkPreview() {
  const invalid=preview.value.findIndex(q=>{
    const expected=calculateExercise(arithmeticParts(q.text))
    return expected===null || !equivalentNumbers(q.accepted[0],expected)
  })
  if (invalid>=0) {
    error.value='راجع نص المسألة '+(invalid+1)+' وناتجها قبل الاعتماد.'
    return false
  }
  return Boolean(preview.value.length)
}
function prepare() {
  error.value=''
  preview.value=[]
  try { preview.value=mode.value==='manual' ? manualTraining(manual.value) : generateTraining(options.value) }
  catch (err) { error.value=err.message }
}
function finish(action) {
  if (!title.value.trim()) { error.value='أدخل اسم التدريب.'; return }
  if (!checkPreview()) return
  emit(action,{title:title.value.trim(),target:target.value,questions:preview.value})
}
</script>

<template>
  <section class="stack">
    <div class="page-title"><h1>إنشاء تدريب مخصص</h1></div>
    <div v-if="templates.length" class="panel row wrap">
      <label class="grow">قالب تدريب<select v-model="templateId" @change="applyTemplate"><option value="">اختر قالبًا</option><option v-for="saved in templates" :key="saved.id" :value="saved.id">{{saved.title}}</option></select></label>
      <button v-if="templateId" type="button" @click="emit('delete-template',templateId);templateId=''">حذف القالب</button>
    </div>
    <form class="panel stack" @submit.prevent="prepare">
      <label>طريقة الإدخال<select v-model="mode"><option value="generate">توليد من الأرقام</option><option value="manual">كتابة المسائل يدويًا</option></select></label>
      <template v-if="mode==='manual'">
        <label>المسائل اليدوية
          <textarea ref="manualInput" v-model="manual" rows="5" dir="ltr" :inputmode="symbolsOpen?'none':undefined" spellcheck="false" placeholder="2 × 7&#10;15 ÷ 2"></textarea>
          <small>اكتب مسألة في كل سطر. يمكنك تعديل الناتج في المعاينة.</small>
        </label>
        <button type="button" class="align-start" :aria-expanded="symbolsOpen" @click="symbolsOpen=!symbolsOpen">أرقام ورموز المسائل</button>
        <div v-if="symbolsOpen" class="manual-keys" dir="ltr" aria-label="لوحة كتابة المسائل" role="group">
          <button v-for="symbol in '7894561230+−×÷.'" :key="symbol" type="button" @pointerdown.prevent @click="insertSymbol(symbol)">{{symbol}}</button>
          <button type="button" aria-label="حذف آخر رمز" @pointerdown.prevent @click="insertSymbol('delete')">⌫</button>
          <button type="button" @pointerdown.prevent @click="insertSymbol('\n')">سطر جديد</button>
        </div>
      </template>
      <template v-else>
        <p class="muted">اختر نطاقًا أو اكتب أرقامًا مفصولة بمسافات لكل طرف.</p>
        <fieldset v-for="operation in trainingOperations" :key="operation.id" class="stack">
          <legend>{{operation.label}}</legend>
          <label class="check"><input v-model="options.operations[operation.id].enabled" type="checkbox">إضافة {{operation.label}}</label>
          <div v-if="options.operations[operation.id].enabled" class="training-grid">
            <TrainingOperands v-model="options.operations[operation.id].first" :label="'الطرف الأول · '+operation.label"/>
            <TrainingOperands v-model="options.operations[operation.id].second" :label="'الطرف الثاني · '+operation.label"/>
          </div>
        </fieldset>
        <label>عدد المسائل<input v-model.number="options.count" type="number" min="1" max="1000" required></label>
        <div class="training-grid">
          <label class="check"><input v-model="options.shuffle" type="checkbox">خلط المسائل</label>
          <label class="check"><input v-model="options.repeat" type="checkbox">السماح بالتكرار</label>
          <label class="check"><input v-model="options.negative" type="checkbox">السماح بالنواتج السالبة</label>
          <label class="check"><input v-model="options.fractions" type="checkbox">السماح بالكسور</label>
        </div>
      </template>
      <button class="primary align-start" type="submit">معاينة المسائل</button>
    </form>
    <div v-if="preview.length" class="panel stack" aria-label="معاينة التدريب">
      <h2>معاينة المسائل · {{preview.length}}</h2>
      <div class="stack training-preview">
        <div v-for="(q,index) in preview" :key="q.id" class="training-grid training-row">
          <label>المسألة {{index+1}}<input v-model="q.text" dir="auto" @input="refreshResult(q)"></label>
          <label>الناتج {{index+1}}<input v-model="q.accepted[0]" inputmode="decimal" dir="ltr" spellcheck="false" @input="q.numeric='fraction'"></label>
          <button type="button" :aria-label="'حذف المسألة '+(index+1)" @click="preview.splice(index,1)">حذف</button>
        </div>
      </div>
      <label>اسم التدريب<input v-model="title" maxlength="100"></label>
      <label>وجهة الحفظ<select v-model="target"><option value="">مكتبة جديدة</option><option v-for="library in libraries" :key="library.id" :value="library.id">{{library.name}}</option></select></label>
      <div class="row wrap">
        <button type="button" class="primary" @click="finish('start')">بدء التدريب دون حفظ</button>
        <button type="button" @click="finish('save')">حفظ في المكتبة</button>
        <button type="button" @click="emit('save-template',trainingTemplate({title,mode,manual,options}))">حفظ الإعدادات كقالب</button>
      </div>
    </div>
    <p v-if="error" class="error" role="alert">{{error}}</p>
  </section>
</template>

<style scoped>
.manual-keys {display:flex;flex-wrap:wrap;gap:.4rem}.manual-keys button {min-height:44px;min-width:44px;padding:.3rem}
.training-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem}
.training-row {grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;align-items:end}
.training-preview {max-height:32rem;overflow:auto;padding:.25rem}
@media(max-width:520px){.training-row {grid-template-columns:minmax(0,1fr) auto}.training-row label:first-child {grid-column:1/-1}}
</style>
