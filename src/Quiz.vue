<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Bookmark, Clock3, Grid2X2, LogOut, Send, UserRound } from '@lucide/vue'
import NumericKeypad from './NumericKeypad.vue'
import { arithmeticParts, defaultNumericDelay, isNumericAnswer, numericAdvanceFor, numericKind } from './numeric'
import { answerCorrect, answered, duration } from './model'
const props = defineProps({run:Object,now:Number,blocked:Boolean})
const emit = defineEmits(['answer','move','mark','submit','exit','keyboard'])
const current = computed(() => props.run.questions[props.run.pos])
const count = computed(() => props.run.questions.filter(q => answered(props.run.answers[q.id],q)).length)
const percent = computed(() => Math.round(100*count.value/props.run.questions.length))
const deadline = computed(() => props.run.questionDeadline || props.run.deadline)
const remaining = computed(() => Math.max(0,Math.ceil((deadline.value-props.now)/1000)))
const map = ref(false)
const feedback=ref('')
const focusMode=computed(()=>['practice','errors'].includes(props.run.mode))
function reportAnswer() {
  const value=props.run.answers[current.value.id]
  if (props.run.immediate && answered(value,current.value) && !current.value.manual) {
    feedback.value=answerCorrect(current.value,value) ? 'إجابة صحيحة' : 'إجابة غير صحيحة'
  }
}
const previousQuestion = computed(() => props.run.questions.findLastIndex((q,i)=>i<props.run.pos && !props.run.expired?.[q.id]))
const nextQuestion = computed(() => props.run.questions.findIndex((q,i)=>i>props.run.pos && !props.run.expired?.[q.id]))
const isMarked = id => props.run.options.mark && props.run.marked.includes(id)
function canMove(index) {
  if (index < 0 || index >= props.run.questions.length || index === props.run.pos || props.run.expired?.[props.run.questions[index].id]) return false
  if (index < props.run.pos) return props.run.options.back
  if (!props.run.options.back && index > nextQuestion.value) return false
  return props.run.options.skip || props.run.questions.slice(props.run.pos,index).every(q => props.run.expired?.[q.id] || answered(props.run.answers[q.id],q))
}
const kind=computed(()=>numericKind(current.value))
const siteKeyboard=computed(()=>props.run.options.numericKeyboard!=='device')
const expression=computed(()=>kind.value && arithmeticParts(current.value.text))
const delay=computed(()=>props.run.options.numericDelay || defaultNumericDelay)
const advanceAt=ref(0)
const readyAnswer=computed(()=>isNumericAnswer(props.run.answers[current.value.id]))
const numericInput=ref(null)
const keyboardInset=ref(0)
let advanceTimer
let advancing=false
function cancelAdvance() {
  clearTimeout(advanceTimer)
  advanceAt.value=0
}
watch([current,()=>props.blocked],cancelAdvance,{flush:'sync'})
function focusNumeric() {
  if (kind.value && (!siteKeyboard.value || matchMedia('(pointer:fine)').matches)) {
    numericInput.value?.focus({preventScroll:true})
  }
}
function switchKeyboard() {
  cancelAdvance()
  keyboardInset.value=0
  const mode=siteKeyboard.value ? 'device' : 'site'
  emit('keyboard',mode)
  // Update and focus during the tap, while iOS still grants keyboard activation.
  numericInput.value?.setAttribute('inputmode',mode==='site' ? 'none' : kind.value==='integer' ? 'numeric' : 'decimal')
  if (mode==='device') numericInput.value?.focus()
  else numericInput.value?.blur()
}
function onVisibilityChange() { if (document.hidden) cancelAdvance() }
function keepInputVisible() {
  const input=numericInput.value
  const viewport=window.visualViewport
  keyboardInset.value=0
  if (!input || input!==document.activeElement || !viewport || siteKeyboard.value) return
  if (Math.abs(viewport.scale-1)<.01) {
    keyboardInset.value=Math.max(0,Math.round(window.innerHeight-viewport.height-viewport.offsetTop))
  }
  const {top,bottom}=input.getBoundingClientRect()
  if (top<viewport.offsetTop || bottom>viewport.offsetTop+viewport.height) {
    input.scrollIntoView({block:'nearest',inline:'nearest'})
  }
}
onMounted(()=>{
  focusNumeric()
  window.visualViewport?.addEventListener('resize',keepInputVisible)
  document.addEventListener('visibilitychange',onVisibilityChange)
  window.addEventListener('pagehide',cancelAdvance)
})
watch(kind,()=>nextTick(focusNumeric))
onBeforeUnmount(()=>{
  cancelAdvance()
  window.visualViewport?.removeEventListener('resize',keepInputVisible)
  document.removeEventListener('visibilitychange',onVisibilityChange)
  window.removeEventListener('pagehide',cancelAdvance)
})
function move(i) {
  cancelAdvance()
  if (!advancing && !props.blocked && canMove(i)) {
    advancing=true
    reportAnswer()
    emit('move',i)
    map.value=false
    nextTick(()=>{advancing=false})
  }
}
function submit() {
  cancelAdvance()
  if (advancing || props.blocked) return
  advancing=true
  emit('submit')
  nextTick(()=>{advancing=false})
}
function advanceNumber() {
  if (advancing || props.blocked || !readyAnswer.value) return
  if (nextQuestion.value>=0) move(nextQuestion.value)
  else submit()
}
function editNumber(value,composing=false) {
  cancelAdvance()
  if (advancing || props.blocked || props.run.locked[current.value.id]) return
  const id=current.value.id
  emit('answer',value)
  if (!composing && numericAdvanceFor(props.run.options,props.run.mode) && isNumericAnswer(value)) {
    const attempt=props.run.id
    advanceAt.value=Date.now()+delay.value
    advanceTimer=setTimeout(()=>{
      cancelAdvance()
      if (!document.hidden && !props.blocked && props.run.id===attempt &&
        current.value.id===id && props.run.answers[id]===value) advanceNumber()
    },delay.value)
  }
}
function pressNumber(key) {
  const value=props.run.answers[current.value.id] || ''
  editNumber(key==='delete' ? value.slice(0,-1) : key==='clear' ? '' : key==='-' ?
    (value.startsWith('-') ? value.slice(1) : '-'+value) : value+key)
}
</script>
<template>
  <div class="stack quiz" :class="{'focus-quiz':focusMode}" :style="{paddingBlockEnd:keyboardInset ? keyboardInset+'px' : undefined}">
    <section class="panel quiz-header">
      <div class="quiz-participant">
        <div
          v-if="run.options.progress"
          class="quiz-progress"
          :style="{'--completion':100*count/run.questions.length+'%'}"
          role="progressbar"
          aria-label="تقدم الاختبار"
          :aria-valuenow="count"
          :aria-valuemax="run.questions.length"
          :aria-valuetext="count+' من '+run.questions.length+' أسئلة مُجابة'"
        ><strong aria-hidden="true">{{percent}}٪</strong></div>
        <img v-if="run.avatar" class="avatar" :src="run.avatar" alt="">
        <span v-else-if="!run.options.progress" class="icon-box"><UserRound :size="20"/></span>
        <div class="quiz-identity"><strong>{{run.name}}</strong><div v-if="!focusMode" class="muted">{{run.title}}</div></div>
      </div>
      <div class="quiz-meta">
        <span v-if="run.options.count" class="pill">السؤال {{run.pos+1}} من {{run.questions.length}}</span>
        <span v-if="deadline && run.options.clock" class="pill row" :aria-label="run.seconds ? 'الوقت المتبقي للسؤال' : 'الوقت المتبقي للاختبار'"><Clock3 :size="17"/><bdi>{{run.seconds ? remaining+' ث' : duration(remaining)}}</bdi></span>
        <button @click="cancelAdvance();emit('exit')"><LogOut :size="17"/> خروج</button>
      </div>
    </section>
    <button v-if="run.options.map" class="mobile-map" :aria-expanded="map" aria-controls="quiz-map" @click="map=!map"><Grid2X2 :size="17"/> خريطة الأسئلة</button>
    <div class="quiz-grid" :class="{'with-map':run.options.map}">
      <section class="panel stack question-card" :class="{numerical:kind}">
        <p v-if="feedback" role="status" class="muted practice-feedback">المسألة السابقة · {{feedback}}</p>
        <h2 dir="auto" aria-live="polite">
          <template v-if="expression">{{expression.before}}<bdi dir="ltr">{{expression.expression}}</bdi>{{expression.after}}</template>
          <template v-else>{{current.text}}</template>
        </h2>
        <img v-if="current.image" class="question-image" :src="current.image" alt="صورة السؤال">
        <input v-if="kind" ref="numericInput" class="numeric-answer" type="text"
          :inputmode="siteKeyboard ? 'none' : kind==='integer' ? 'numeric' : 'decimal'"
          autocomplete="off" autocapitalize="off" autocorrect="off" :spellcheck="false" enterkeyhint="next"
          :value="run.answers[current.id] || ''" :disabled="run.locked[current.id]"
          aria-label="إجابتك" placeholder="الناتج" dir="ltr" @blur="keyboardInset=0" @input="editNumber($event.target.value,$event.isComposing)" @compositionend="editNumber($event.target.value)" @keydown.enter.prevent="!$event.repeat && advanceNumber()">
        <div v-if="kind" class="numeric-controls">
          <button type="button" class="text-button" @click="switchKeyboard">استخدم {{siteKeyboard?'لوحة الجهاز':'لوحة الموقع'}}</button>
          <div class="numeric-countdown" aria-hidden="true">
            <progress v-if="advanceAt" :value="Math.max(0,Math.min(delay,advanceAt-now))" :max="delay" aria-label="الوقت قبل الانتقال التلقائي"></progress>
          </div>
          <NumericKeypad :kind="kind" :disabled="run.locked[current.id]" :incomplete="!readyAnswer" @key="pressNumber" @next="advanceNumber"/>
        </div>
        <textarea v-if="current.type==='text' && !kind" :value="run.answers[current.id] || ''" :disabled="run.locked[current.id]" rows="4" dir="auto" aria-label="إجابتك" placeholder="اكتب إجابتك هنا" @input="emit('answer',$event.target.value)"/>
        <button v-for="(o,i) in current.options" :key="o.id" class="answer" :class="{selected:run.answers[current.id]===o.id}" :aria-pressed="run.answers[current.id]===o.id" :disabled="run.locked[current.id]" @click="emit('answer',o.id)">
          <span class="option-number">{{i+1}}</span>{{o.text}}<img v-if="o.image" class="attachment" :src="o.image" alt="صورة الخيار">
        </button>
        <div class="row wrap">
          <button v-if="run.options.back" :disabled="!canMove(previousQuestion)" @click="move(previousQuestion)"><ArrowRight :size="17"/> السابق</button>
          <button v-if="nextQuestion>=0 && !(focusMode && kind && siteKeyboard)" class="primary" :disabled="!canMove(nextQuestion)" @click="move(nextQuestion)">التالي <ArrowLeft :size="17"/></button>
          <button v-if="run.options.skip && nextQuestion>=0" @click="move(nextQuestion)">تخطي السؤال</button>
          <button v-if="run.options.mark" :class="{selected:isMarked(current.id)}" :aria-pressed="isMarked(current.id)" @click="emit('mark')"><Bookmark :size="17"/> مراجعة لاحقًا</button>
        </div>
        <button class="finish-button" @click="submit"><Send :size="17"/> إنهاء الاختبار</button>
      </section>
      <aside v-if="run.options.map" id="quiz-map" class="panel question-map" :class="{open:map}">
        <h3>خريطة الأسئلة</h3>
        <div class="map-grid">
          <button v-for="(q,i) in run.questions" :key="q.id" :disabled="!canMove(i)" :aria-current="i===run.pos?'step':undefined"
            :class="{selected:i===run.pos,done:answered(run.answers[q.id],q),marked:isMarked(q.id)}"
            :title="isMarked(q.id)?'للمراجعة':answered(run.answers[q.id],q)?'تمت الإجابة':'غير مجاب'" @click="move(i)">{{i+1}}</button>
        </div>
        <small class="muted">مظلّل: تمت الإجابة<span v-if="run.options.mark"> · نقطة: للمراجعة</span></small>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.focus-quiz .question-card h2 {font-size:clamp(1.45rem,4vw,2.5rem)}
.focus-quiz .question-card {animation:none}
.practice-feedback {text-align:center}
.numerical {animation:none}
.numerical h2,.numeric-answer {text-align:center}
.numerical .numeric-answer {font-size:max(20px,1.4rem);max-width:26rem;justify-self:center}
.numerical h2 {font-size:clamp(1.5rem,4.6vw,2.85rem);overflow-wrap:anywhere}
.numeric-controls {display:grid;justify-items:center;gap:.25rem;min-width:0}
.numeric-countdown {inline-size:min(100%,32rem);block-size:5px}
.numeric-countdown progress {display:block;width:100%;height:5px;accent-color:var(--control-accent)}
.numeric-controls > button {min-height:44px}
.quiz-header {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  justify-content:space-between;
  gap:.85rem 1.2rem;
}
.quiz-participant,.quiz-meta {
  display:flex;
  align-items:center;
  gap:.6rem;
  min-width:0;
}
.quiz-participant {flex:1 1 14rem}
.quiz-meta {flex-wrap:wrap;justify-content:end}
.quiz-identity {min-width:0;overflow-wrap:anywhere}
.quiz-identity strong {font-size:1.12rem}
.quiz-identity .muted {font-size:.9rem}
.quiz-progress {
  isolation:isolate;
  position:relative;
  display:grid;
  place-items:center;
  width:58px;
  aspect-ratio:1;
  flex:none;
  border-radius:50%;
  background:conic-gradient(var(--control-accent) var(--completion), var(--border) 0);
  color:var(--accent-text);
  font-size:.9rem;
  font-variant-numeric:tabular-nums;
}
.quiz-progress::before {
  position:absolute;
  inset:5px;
  z-index:-1;
  border-radius:inherit;
  background:var(--card);
  content:'';
}
.quiz-progress strong {line-height:1}
.map-grid {
  max-block-size:min(44vh,23rem);
  overflow:auto;
  overscroll-behavior:contain;
  scrollbar-width:thin;
  padding:.2rem;
  margin-inline:-.2rem;
}
@media(max-width:680px) {
  .quiz-header {padding:.9rem}
  .quiz-meta {width:100%;justify-content:start}
  .quiz-meta button {margin-inline-start:auto}
  .quiz-progress {width:51px}
  .quiz-participant .avatar {width:38px;height:38px}
}
</style>
