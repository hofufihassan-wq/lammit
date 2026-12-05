<script setup>
import { computed, ref } from 'vue'
import { ArrowDown, ArrowUp, Copy, Layers, Pencil, Play, Plus } from '@lucide/vue'
import LibraryIcon from './LibraryIcon.vue'
import QuizQuestionPicker from './QuizQuestionPicker.vue'
import QuizTiming from './QuizTiming.vue'
import { libraryIcons } from './library-icons.js'
import { cleanLevel, quizCount, quizTime, timeFields, validTestSeconds } from './levels.js'
import { copy, duration, id } from './model.js'
import { selectedQuizQuestions } from './quiz-selection.js'

const props=defineProps({levels:Array,libraries:Array,sequential:Boolean})
const emit=defineEmits(['save','move','status','start','sequential'])
const draft=ref(null)
const error=ref('')
const active=computed(()=>props.levels.filter(level=>level.status==='active'))
const questions=computed(()=>draft.value ? selectedQuizQuestions(props.libraries,draft.value).length : 0)
const time=computed(()=>draft.value ? quizTime(draft.value) : 0)
const names={archived:'الأرشيف',deleted:'سلة المستويات'}
const makeTitle=level=>level ? (level.name+' · نسخة').slice(0,80) : ''

function edit(level,duplicate=false) {
  const base=level ? copy(level) : {name:'',description:'',color:'',icon:'',ids:[],exact:{},mathSelection:{},questionType:'',count:'all',time:0,pass:75,reward:'',shuffle:false,shuffleOptions:false,status:'active'}
  const fresh=!level || duplicate
  draft.value={
    ...base,...timeFields(base.time),
    id:fresh ? id() : base.id,
    name:duplicate ? makeTitle(level) : base.name,
    status:duplicate ? 'active' : base.status,
    size:base.count==='all' ? 'all' : 'custom',
    custom:base.count==='all' ? 1 : base.count
  }
  error.value=''
  window.scrollTo(0,0)
}

function save() {
  const value=draft.value
  const count=quizCount(value,questions.value)
  if (!value.name.trim()) error.value='اكتب اسم المستوى.'
  else if (!Number.isInteger(count) || count<1 || count>questions.value) error.value='حدّد أسئلة وعددًا متاحًا لهذا المستوى.'
  else if (!validTestSeconds(time.value)) error.value='راجع دقائق وثواني المدة الإجمالية.'
  else if (!Number.isInteger(value.pass) || value.pass<1 || value.pass>100) error.value='أدخل نسبة اجتياز بين ١ و١٠٠.'
  else {
    emit('save',cleanLevel({...value,count:value.size==='all' ? 'all' : count,time:time.value}))
    draft.value=null
  }
}
</script>

<template>
  <div class="stack">
    <div class="page-title row between wrap">
      <div><h1>{{draft ? 'إعداد المستوى' : 'مستويات الاختبارات'}}</h1></div>
      <button v-if="!draft" class="primary" @click="edit()"><Plus :size="18"/> إنشاء مستوى</button>
      <button v-else @click="draft=null">العودة للمستويات</button>
    </div>
    <form v-if="draft" class="stack" novalidate @submit.prevent="save">
      <section class="panel stack">
        <h2>بيانات المستوى</h2>
        <div class="setup-format">
          <label>اسم المستوى<input v-model="draft.name" maxlength="80" required></label>
          <label>نسبة الاجتياز (%)<input v-model.number="draft.pass" type="number" min="1" max="100" step="1" inputmode="numeric"></label>
        </div>
        <label>وصف المستوى<textarea v-model="draft.description" maxlength="240" rows="2"></textarea></label>
        <details>
          <summary>الأيقونة واللون والمكافأة</summary>
          <div class="stack level-extra">
            <div class="setup-format">
              <label>أيقونة المستوى
                <select v-model="draft.icon">
                  <option value="">تلقائية</option>
                  <option v-for="icon in libraryIcons" :key="icon.key" :value="icon.key">{{icon.label}}</option>
                </select>
              </label>
              <div class="row wrap">
                <label class="grow">لون المستوى<input type="color" :value="draft.color || '#8b7cf6'" @input="draft.color=$event.target.value"></label>
                <button v-if="draft.color" type="button" @click="draft.color=''">اللون الافتراضي</button>
              </div>
            </div>
            <label>مكافأة الاجتياز<input v-model="draft.reward" maxlength="120" placeholder="مثال: اختيار اللعبة القادمة"></label>
          </div>
        </details>
      </section>
      <section class="panel stack">
        <h2>المكتبات والأقسام والمسائل</h2>
        <QuizQuestionPicker :libraries="libraries" :form="draft" :available="questions"/>
      </section>
      <QuizTiming :form="draft" :available="questions" :time="time"/>
      <details class="panel">
        <summary>ترتيب الأسئلة</summary>
        <label class="check"><input v-model="draft.shuffle" type="checkbox">خلط الأسئلة</label>
        <label class="check"><input v-model="draft.shuffleOptions" type="checkbox">خلط الخيارات</label>
      </details>
      <div class="panel row wrap between">
        <p v-if="error" class="error" role="alert">{{error}}</p>
        <button type="submit" class="primary">حفظ المستوى</button>
      </div>
    </form>

    <template v-else>
      <label class="panel check"><input type="checkbox" :checked="sequential" @change="$emit('sequential',$event.target.checked)">اشتراط اجتياز المستوى السابق</label>
      <div v-if="!active.length" class="panel row"><Layers :size="22"/><p>أنشئ مستوى وحدّد أسئلته لبدء اختبار منه.</p></div>
      <article v-for="(level,index) in active" :key="level.id" class="panel stack level-card" :aria-label="level.name" :style="{'--level-color':level.color || 'var(--control-accent)'}">
        <div class="row">
          <LibraryIcon :name="level.icon || 'layers'" :color="level.color" compact/>
          <div class="stack compact"><h2>{{level.name}}</h2><p v-if="level.description" class="muted">{{level.description}}</p></div>
        </div>
        <p class="muted">{{level.count==='all'?'جميع الأسئلة المحددة':level.count+' سؤال'}} · {{level.time?duration(level.time):'بدون مؤقت'}} · اجتياز {{level.pass}}٪</p>
        <div class="row wrap">
          <button class="primary" @click="$emit('start',level)"><Play :size="16"/> ابدأ من المستوى</button>
          <button @click="edit(level)"><Pencil :size="16"/> تعديل المستوى</button>
          <button @click="edit(level,true)"><Copy :size="16"/> نسخ المستوى</button>
          <button aria-label="رفع المستوى" :disabled="index===0" @click="$emit('move',level.id,-1)"><ArrowUp :size="18"/></button>
          <button aria-label="خفض المستوى" :disabled="index===active.length-1" @click="$emit('move',level.id,1)"><ArrowDown :size="18"/></button>
        </div>
        <div class="row wrap">
          <button class="text-button" @click="$emit('status',level.id,'archived')">أرشفة المستوى</button>
          <button class="text-button" @click="$emit('status',level.id,'deleted')">حذف المستوى</button>
        </div>
      </article>
      <details v-for="(title,status) in names" :key="status" class="panel">
        <summary>{{title}} · {{levels.filter(level=>level.status===status).length}}</summary>
        <article v-for="level in levels.filter(level=>level.status===status)" :key="level.id" class="row wrap between level-extra" :aria-label="level.name">
          <strong>{{level.name}}</strong>
          <button @click="$emit('status',level.id,'active')">استعادة المستوى</button>
        </article>
      </details>
    </template>
  </div>
</template>

<style scoped>
.level-card {border-inline-start:.22rem solid var(--level-color)}
.level-extra {margin-block-start:.65rem}
</style>
