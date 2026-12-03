<script setup>
import { ref } from 'vue'
import { generateTraining, manualTraining, trainingOperations, trainingTemplate } from './training'
import { isNumericAnswer } from './numeric'

const props=defineProps({libraries:Array,templates:Array})
const emit=defineEmits(['save','start','save-template','delete-template'])
const initial=trainingTemplate()
const mode=ref(initial.mode)
const manual=ref(initial.manual)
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
function prepare() {
  error.value=''
  try { preview.value=mode.value==='manual' ? manualTraining(manual.value) : generateTraining(options.value) }
  catch (err) { error.value=err.message }
}
function finish(action) {
  if (!title.value.trim() || !preview.value.length || preview.value.some(q=>!q.text.trim() || !isNumericAnswer(q.accepted[0]))) {
    error.value='أدخل اسم التدريب وتحقق من نصوص المسائل وإجاباتها.'
    return
  }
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
      <label v-if="mode==='manual'">المسائل اليدوية
        <textarea v-model="manual" rows="5" dir="ltr" placeholder="2 × 7&#10;15 ÷ 2"></textarea>
        <small>اكتب مسألة في كل سطر. يمكنك تعديل الناتج في المعاينة.</small>
      </label>
      <template v-else>
        <p class="muted">اكتب أرقامًا مفصولة بمسافات أو نطاقًا مثل 1..12 لكل طرف.</p>
        <fieldset v-for="operation in trainingOperations" :key="operation.id" class="stack">
          <legend>{{operation.label}}</legend>
          <label class="check"><input v-model="options.operations[operation.id].enabled" type="checkbox">إضافة {{operation.label}}</label>
          <div v-if="options.operations[operation.id].enabled" class="training-grid">
            <label>الطرف الأول · {{operation.label}}<input v-model="options.operations[operation.id].first" dir="ltr"></label>
            <label>الطرف الثاني · {{operation.label}}<input v-model="options.operations[operation.id].second" dir="ltr"></label>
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
          <label>المسألة {{index+1}}<input v-model="q.text" dir="auto"></label>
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
.training-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem}
.training-row {grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;align-items:end}
.training-preview {max-height:32rem;overflow:auto;padding:.25rem}
@media(max-width:520px){.training-row {grid-template-columns:minmax(0,1fr) auto}.training-row label:first-child {grid-column:1/-1}}
</style>
