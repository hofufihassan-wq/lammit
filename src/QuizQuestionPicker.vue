<script setup>
import { useId } from 'vue'
import LibrarySections from './LibrarySections.vue'
import QuizLibraryPicker from './QuizLibraryPicker.vue'
import { mathLibraryId } from './library-folders.js'
import { quizLibraryQuestions } from './quiz-selection.js'

defineProps({libraries:Array,form:Object,available:Number})
const formatName=useId()
const tables={easy:'١ إلى ٣',medium:'٤ إلى ٧',hard:'٨ إلى ١٠'}
</script>

<template>
  <fieldset class="setup-question-type">
    <legend>نوع الأسئلة</legend>
    <div class="setup-types">
      <label v-for="(label,key) in {'':'كل الأنواع',choice:'اختيار من متعدد',boolean:'صح أو خطأ',text:'اكتب الإجابة بنفسك'}"
        :key="key" class="setup-type" :class="{selected:form.questionType===key}">
        <input v-model="form.questionType" :name="formatName" type="radio" :value="key">{{label}}
      </label>
    </div>
  </fieldset>
  <p v-if="form.retry">{{form.retry.title}} · إعادة الاختبار</p>
  <p v-else-if="form.subset">{{form.subset.title}}</p>
  <template v-else>
    <QuizLibraryPicker :libraries="libraries" :form="form"/>
    <details v-for="library in libraries.filter(item=>form.ids.includes(item.id))" :key="library.id" class="setup-exact">
      <summary>تحديد أسئلة · {{library.name}}</summary>
      <LibrarySections v-model="form.exact[library.id]" :library="library"
        :questions="quizLibraryQuestions(library,{...form,exact:{}}).map(q=>({...q,id:q.sourceId || q.id}))" pick/>
      <button v-if="form.exact[library.id]" type="button" @click="delete form.exact[library.id]">إلغاء التحديد المخصص</button>
    </details>
  </template>
  <p v-if="form.level && form.ids.includes(mathLibraryId)" class="muted">جداول {{tables[form.level]}} للأسئلة الحسابية التي لم يُحدّد مستواها في المكتبة.</p>
  <strong role="status">{{available}} سؤال متاح</strong>
</template>

<style scoped>
.setup-question-type {margin:0;padding:.55rem .7rem .7rem}
.setup-question-type legend {font-weight:800}
.setup-exact {border:1px solid var(--border);border-radius:.7rem;padding:.65rem}
.setup-exact > button {margin-block-start:.5rem}
</style>
