<script setup>
import { Eye, FileCheck2, Shuffle } from '@lucide/vue'
import SettingSwitch from './SettingSwitch.vue'
import { flags } from './model'

defineProps({ options:{type:Object,required:true} })

const groups = [
  { title:'الترتيب والتنقل', icon:Shuffle, keys:['shuffle','shuffleOptions','back','skip','edit','mark'] },
  { title:'أثناء الحل', icon:Eye, keys:['map','progress','count','clock'] },
  { title:'الحفظ والتسليم', icon:FileCheck2, keys:['autosave','confirm','effects'] }
]

const details = {
  mark:'إظهار زر «مراجعة لاحقًا» بجانب أزرار التنقل.',
  progress:'دائرة بجانب اسم المتسابق تتحدّث مع كل إجابة.',
  confirm:'عرض كل الإجابات في صفحة مراجعة قبل التسليم.'
}
</script>

<template>
  <div class="quiz-options">
    <fieldset v-for="group in groups" :key="group.title" class="quiz-option-group">
      <legend><component :is="group.icon" :size="17" aria-hidden="true"/><span>{{ group.title }}</span></legend>
      <div class="quiz-option-grid">
        <SettingSwitch v-for="key in group.keys" :key="key" v-model="options[key]"
          :label="flags[key]" :description="details[key]"/>
      </div>
    </fieldset>
  </div>
</template>

<style scoped>
.quiz-options {display:grid;gap:.8rem;min-width:0}
.quiz-option-group {width:100%;padding:.35rem .48rem .52rem;margin:0;border-radius:13px}
.quiz-option-group legend {display:flex;align-items:center;gap:.45rem;color:var(--accent-text);font-size:.88rem;font-weight:800}
.quiz-option-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.15rem .35rem}
@media(max-width:600px) {
  .quiz-option-grid {grid-template-columns:1fr}
}
</style>
