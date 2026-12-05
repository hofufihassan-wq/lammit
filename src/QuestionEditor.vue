<script setup>
import { computed, ref, useId } from 'vue'
import { Eye, ImagePlus, Keyboard, Plus, Save, Sparkles, Trash2 } from '@lucide/vue'
import { suggestArithmeticExplanation } from './arithmetic'
import { isNumericAnswer, numericKind } from './numeric'
import { choice, copy, labels, question, quizLevels, valid } from './model'
import { imageFile } from './storage'

const props = defineProps({ initial:Object })
const emit = defineEmits(['save','close'])
const form = ref(props.initial ? copy(props.initial) : question())
let saved=JSON.stringify(form.value)
defineExpose({dirty:()=>JSON.stringify(form.value)!==saved})
const preview = ref(false)
const error = ref('')
const promptInput = ref(null)
const keypadOpen = ref(false)
const noteId = useId()
const suggestion = computed(() => suggestArithmeticExplanation(form.value.text))
const answerMode=computed(()=>numericKind(form.value))
const digits = [...'١٢٣٤٥٦٧٨٩٠']
const symbols = [
  { key:'+', name:'زائد' }, { key:'−', name:'ناقص' }, { key:'×', name:'ضرب' }, { key:'÷', name:'قسمة' },
  { key:'=', name:'يساوي' }, { key:'٫', name:'فاصلة عشرية' }, { key:'(', name:'فتح قوس' }, { key:')', name:'إغلاق قوس' }
]

function changeType(event) {
  const next = question(event.target.value)
  const {id,text,image,points,note,explanation,difficulty,category,tags} = form.value
  form.value = {...next,id,text,image,points,note,explanation,difficulty,category,tags}
}
function insertSymbol(symbol) {
  const input = promptInput.value
  const {selectionStart,selectionEnd} = input
  input.setRangeText(symbol,selectionStart,selectionEnd,'end')
  form.value.text = input.value
  input.focus()
}
async function attach(event,target) {
  try { target.image = await imageFile(event.target.files[0]); error.value = '' }
  catch (err) { error.value = err.message }
}
function commit(again) {
  if (!valid(form.value)) {
    error.value = 'أكمل نص السؤال والإجابة الصحيحة والدرجة.'
    return
  }
  const kind=numericKind(form.value)
  if (kind && form.value.accepted.some(value=>value.trim() && !isNumericAnswer(value))) {
    error.value='راجع الإجابات الرقمية، مثل ١٢ أو −٥ أو ٧٫٥ أو ١/٢.'
    return
  }
  emit('save',copy({...form.value,numeric:kind || form.value.numeric}),again)
  if (again) {
    form.value = question(form.value.type)
    saved=JSON.stringify(form.value)
    preview.value = false
    error.value = ''
    promptInput.value.focus()
  }
}
</script>

<template>
  <form class="question-editor stack" @submit.prevent="commit(false)">
    <div class="editor-meta">
      <label>
        نوع السؤال
        <select :value="form.type" @change="changeType">
          <option v-for="(label,key) in labels" :key="key" :value="key">{{label}}</option>
        </select>
      </label>
      <label>الدرجة<input v-model.number="form.points" type="number" min="0.01" step="any" required></label>
    </div>

    <details class="editor-section">
      <summary>مستوى السؤال والتصنيف والوسوم</summary>
      <label>مستوى السؤال
        <select v-model="form.difficulty">
          <option :value="undefined">غير محدد</option>
          <option v-for="(label,value) in quizLevels" :key="value" :value="value">{{label}}</option>
        </select>
      </label>
      <label>التصنيف<input v-model="form.category" maxlength="100"></label>
      <label>الوسوم<input v-model="form.tags" maxlength="200" placeholder="مثال: مراجعة، أسبوع ١"></label>
    </details>
    <section class="editor-section stack" aria-label="كتابة السؤال">
      <div class="row between wrap">
        <label for="question-editor-prompt">نص السؤال</label>
        <button type="button" class="keypad-toggle" :class="{selected:keypadOpen}" :aria-expanded="keypadOpen" aria-controls="question-editor-keypad" @click="keypadOpen=!keypadOpen">
          <Keyboard :size="17" aria-hidden="true"/> أرقام ورموز
        </button>
      </div>
      <div v-if="keypadOpen" id="question-editor-keypad" class="editor-keypad" role="group" aria-label="الأرقام والرموز الرياضية">
        <div class="keypad-keys keypad-digits" dir="ltr">
          <button v-for="digit in digits" :key="digit" type="button" @click="insertSymbol(digit)">{{digit}}</button>
        </div>
        <div class="keypad-keys" dir="ltr">
          <button v-for="symbol in symbols" :key="symbol.key" :aria-label="symbol.name" :title="symbol.name" type="button" @click="insertSymbol(symbol.key)">{{symbol.key}}</button>
        </div>
      </div>
      <textarea id="question-editor-prompt" ref="promptInput" v-model="form.text" dir="auto" rows="3" placeholder="اكتب نص السؤال" required />
      <div class="row wrap">
        <label class="button editor-image-button">
          <ImagePlus :size="17" aria-hidden="true"/> صورة السؤال
          <input type="file" class="sr-only" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" @change="attach($event,form)">
        </label>
        <template v-if="form.image">
          <img class="attachment" :src="form.image" alt="صورة السؤال">
          <button type="button" @click="form.image=''">إزالة الصورة</button>
        </template>
      </div>
    </section>

    <fieldset class="editor-section stack editor-answers">
      <legend>{{form.type==='text' ? 'الإجابات المقبولة' : 'الخيارات والإجابة الصحيحة'}}</legend>
      <template v-if="form.type==='text'">
        <div class="editor-checks">
          <label class="check"><input v-model="form.manual" type="checkbox">يتطلب تصحيحًا يدويًا</label>
          <label class="check"><input v-model="form.flexible" type="checkbox">تجاهل التشكيل واختلاف أشكال الحروف</label>
        </div>
        <label>لوحة الإجابة
          <select v-model="form.numeric">
            <option :value="undefined">تلقائي حسب السؤال</option><option value="text">نص عادي</option><option value="integer">أعداد صحيحة</option>
            <option value="decimal">أعداد عشرية</option><option value="fraction">كسور وأعداد عشرية</option>
          </select>
        </label>
        <div v-for="(_,i) in form.accepted" :key="i" class="editor-accepted">
          <label>الإجابة المقبولة {{i+1}}<input v-model="form.accepted[i]" dir="auto" :inputmode="answerMode==='integer' ? 'numeric' : answerMode ? 'decimal' : undefined" :spellcheck="answerMode ? false : undefined" :autocomplete="answerMode ? 'off' : undefined"></label>
          <button v-if="form.accepted.length>1" type="button" class="editor-icon-button" aria-label="حذف إجابة" @click="form.accepted.splice(i,1)"><Trash2 :size="17"/></button>
        </div>
        <button class="align-start" type="button" @click="form.accepted.push('')"><Plus :size="17"/> إضافة إجابة مقبولة</button>
      </template>
      <template v-else>
        <div class="editor-options" :class="{'boolean-options':form.type==='boolean'}">
          <div v-for="(option,i) in form.options" :key="option.id" class="editor-option" :class="{'editor-correct':form.correct===option.id}">
            <label v-if="form.type==='boolean'" class="check">
              <input v-model="form.correct" type="radio" name="correct" :value="option.id"> {{option.text}}
            </label>
            <template v-else>
              <label>الخيار {{i+1}}<input v-model="option.text" dir="auto" placeholder="نص الخيار"></label>
              <div class="row wrap editor-option-controls">
                <label class="check"><input v-model="form.correct" type="radio" name="correct" :value="option.id">صحيح</label>
                <label class="button editor-icon-button" title="صورة الخيار">
                  <ImagePlus :size="17" aria-hidden="true"/><span class="sr-only">صورة الخيار {{i+1}}</span>
                  <input type="file" class="sr-only" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" @change="attach($event,option)">
                </label>
                <button v-if="form.options.length>2" type="button" class="editor-icon-button" aria-label="حذف خيار" @click="form.options.splice(i,1)"><Trash2 :size="17"/></button>
              </div>
              <div v-if="option.image" class="row wrap">
                <img class="attachment" :src="option.image" alt="صورة الخيار">
                <button type="button" @click="option.image=''">إزالة الصورة</button>
              </div>
            </template>
          </div>
        </div>
        <button v-if="form.type==='choice' && form.options.length<6" type="button" class="align-start" @click="form.options.push(choice())"><Plus :size="17"/> إضافة خيار</button>
      </template>
    </fieldset>

    <section class="editor-section stack" aria-label="الشرح والملاحظات">
      <label>شرح الإجابة<textarea v-model="form.explanation" class="editor-writing" dir="auto" rows="2" placeholder="يظهر للمتسابق بعد التسليم" /></label>
      <div v-if="suggestion" class="editor-suggestion">
        <Sparkles :size="19" aria-hidden="true"/>
        <div>
          <strong>اقتراح شرح حسابي</strong>
          <p>{{suggestion}}</p>
        </div>
        <button v-if="form.explanation!==suggestion" type="button" @click="form.explanation=suggestion">استخدم الاقتراح</button>
      </div>
      <div class="editor-note">
        <label :for="noteId">ملاحظة خاصة</label>
        <textarea :id="noteId" v-model="form.note" class="editor-writing" dir="auto" rows="4" placeholder="اكتب ملاحظتك هنا" />
      </div>
    </section>

    <p v-if="error" class="error" role="alert">{{error}}</p>
    <div v-if="preview" class="editor-section stack" aria-label="معاينة السؤال">
      <strong>{{form.text || 'نص السؤال'}}</strong>
      <img v-if="form.image" class="attachment" :src="form.image" alt="صورة السؤال">
      <input v-if="form.type==='text'" aria-label="الإجابة في المعاينة" placeholder="اكتب إجابتك هنا">
      <div v-for="option in form.options" :key="option.id" class="row wrap">
        {{option.text}}<img v-if="option.image" class="attachment" :src="option.image" alt="صورة الخيار">
      </div>
    </div>
    <footer class="editor-actions">
      <button class="primary" type="submit"><Save :size="17"/> حفظ السؤال</button>
      <button type="button" @click="commit(true)">حفظ وإضافة سؤال آخر</button>
      <button type="button" :aria-pressed="preview" @click="preview=!preview"><Eye :size="17"/> معاينة السؤال</button>
      <button type="button" @click="emit('close')">إلغاء</button>
    </footer>
  </form>
</template>

<style scoped>
.question-editor {gap:.9rem}
.editor-meta {display:grid;grid-template-columns:minmax(0,2fr) minmax(70px,1fr);gap:.75rem}
.editor-section {border:1px solid var(--border);background:color-mix(in srgb,var(--field) 45%,var(--card));border-radius:15px;padding:.9rem;gap:.75rem}
.editor-section legend {font-weight:800}
.editor-keypad {display:grid;gap:.4rem;border-radius:12px;background:var(--card);padding:.5rem}
.keypad-keys {display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:.3rem}
.keypad-digits {grid-template-columns:repeat(10,minmax(0,1fr))}
.keypad-keys button {padding:.25rem;min-height:40px;font-size:1.1rem}
.keypad-toggle,.editor-image-button {min-height:38px;padding:.4rem .65rem;font-size:.9rem}
.editor-options,.editor-checks {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}
.editor-option {display:grid;gap:.45rem;align-content:start;min-width:0;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:.65rem}
.editor-option.editor-correct {border-color:color-mix(in srgb,var(--good) 65%,var(--border));background:color-mix(in srgb,var(--good) 9%,var(--card))}
.editor-option-controls {gap:.35rem}
.editor-option-controls .check {margin-inline-end:auto}
.editor-icon-button {width:38px;min-height:38px;padding:.35rem}
.editor-accepted {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.55rem;align-items:end}
.editor-suggestion {display:flex;align-items:flex-start;gap:.6rem;border:1px solid color-mix(in srgb,var(--accent) 35%,var(--border));border-radius:11px;padding:.65rem;background:color-mix(in srgb,var(--accent) 9%,var(--card))}
.editor-suggestion > svg {color:var(--accent-text);flex:none;margin-top:.12rem}
.editor-suggestion > div {flex:1;min-width:0}
.editor-suggestion button {min-height:36px;font-size:.9rem;padding:.38rem .62rem}
.editor-note {display:grid;gap:.4rem}
.editor-writing {font-family:Tajawal,system-ui,Tahoma,sans-serif;font-size:max(16px,1.0625rem);font-weight:400;line-height:1.65;text-align:start;unicode-bidi:plaintext}
.editor-writing::placeholder {color:var(--muted);opacity:1}
.editor-actions {display:flex;flex-wrap:wrap;gap:.55rem;border-top:1px solid var(--border);padding-top:.85rem}
@media(max-width:520px) {
  .editor-options:not(.boolean-options),.editor-checks {grid-template-columns:minmax(0,1fr)}
  .keypad-digits {grid-template-columns:repeat(5,minmax(0,1fr))}
  .keypad-keys:not(.keypad-digits) {grid-template-columns:repeat(4,minmax(0,1fr))}
  .editor-suggestion {flex-wrap:wrap}
  .editor-suggestion button {margin-inline-start:1.8rem}
  .editor-actions {display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .editor-actions button {padding-inline:.35rem}
}
</style>
