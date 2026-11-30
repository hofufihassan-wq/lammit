<script setup>
import { computed, ref } from 'vue'
import { ArrowLeft, ArrowRight, Bookmark, Clock3, Grid2X2, LogOut, Send } from '@lucide/vue'
import { answered, duration } from './model'
const props = defineProps({run:Object,now:Number})
const emit = defineEmits(['answer','move','mark','submit','exit'])
const current = computed(() => props.run.questions[props.run.pos])
const count = computed(() => props.run.questions.filter(q => answered(props.run.answers[q.id])).length)
const remaining = computed(() => Math.max(0,Math.ceil((props.run.deadline-props.now)/1000)))
const map = ref(false)
function canMove(index) {
  if (index === props.run.pos) return false
  if (index < props.run.pos) return props.run.options.back
  if (!props.run.options.back && index > props.run.pos+1) return false
  return props.run.options.skip || props.run.questions.slice(props.run.pos,index).every(q => answered(props.run.answers[q.id]))
}
function move(i) { if (canMove(i)) { emit('move',i); map.value=false } }
</script>
<template>
  <div class="stack quiz">
    <section class="panel row between wrap">
      <div class="row"><img v-if="run.avatar" class="avatar" :src="run.avatar" alt=""><div><strong>{{run.name}}</strong><div class="muted">{{run.title}}</div></div></div>
      <span v-if="run.options.count">السؤال {{run.pos+1}} من {{run.questions.length}}</span>
      <span v-if="run.deadline && run.options.clock" class="pill row"><Clock3 :size="17"/><bdi>{{duration(remaining)}}</bdi></span>
      <button @click="emit('exit')"><LogOut :size="17"/> خروج</button>
    </section>
    <div v-if="run.options.progress" class="stack"><div class="row between"><span>تقدم الاختبار</span><span>{{Math.round(100*count/run.questions.length)}}٪</span></div><progress :value="count" :max="run.questions.length" aria-label="تقدم الاختبار"/></div>
    <button v-if="run.options.map" class="mobile-map" @click="map=!map"><Grid2X2 :size="17"/> خريطة الأسئلة</button>
    <div class="quiz-grid" :class="{'with-map':run.options.map}">
      <section :key="current.id" class="panel stack question-card">
        <h2>{{current.text}}</h2>
        <img v-if="current.image" class="question-image" :src="current.image" alt="صورة السؤال">
        <textarea v-if="current.type==='text'" :value="run.answers[current.id] || ''" :disabled="run.locked[current.id]" rows="4" aria-label="إجابتك" placeholder="اكتب إجابتك هنا" @input="emit('answer',$event.target.value)"/>
        <button v-for="(o,i) in current.options" :key="o.id" class="answer" :class="{selected:run.answers[current.id]===o.id}" :aria-pressed="run.answers[current.id]===o.id" :disabled="run.locked[current.id]" @click="emit('answer',o.id)">
          <span class="option-number">{{i+1}}</span>{{o.text}}<img v-if="o.image" class="attachment" :src="o.image" alt="صورة الخيار">
        </button>
        <div class="row wrap">
          <button v-if="run.options.back" :disabled="!canMove(run.pos-1) || run.pos===0" @click="move(run.pos-1)"><ArrowRight :size="17"/> السابق</button>
          <button v-if="run.pos+1<run.questions.length" class="primary" :disabled="!canMove(run.pos+1)" @click="move(run.pos+1)">التالي <ArrowLeft :size="17"/></button>
          <button v-if="run.options.skip && run.pos+1<run.questions.length" @click="move(run.pos+1)">تخطي السؤال</button>
          <button v-if="run.options.mark" :class="{selected:run.marked.includes(current.id)}" :aria-pressed="run.marked.includes(current.id)" @click="emit('mark')"><Bookmark :size="17"/> مراجعة لاحقًا</button>
        </div>
        <button class="finish-button" @click="emit('submit')"><Send :size="17"/> إنهاء الاختبار</button>
      </section>
      <aside v-if="run.options.map" class="panel question-map" :class="{open:map}">
        <h3>خريطة الأسئلة</h3>
        <div class="map-grid">
          <button v-for="(q,i) in run.questions" :key="q.id" :disabled="!canMove(i)" :aria-current="i===run.pos?'step':undefined"
            :class="{selected:i===run.pos,done:answered(run.answers[q.id]),marked:run.marked.includes(q.id)}"
            :title="run.marked.includes(q.id)?'للمراجعة':answered(run.answers[q.id])?'تمت الإجابة':'غير مجاب'" @click="move(i)">{{i+1}}</button>
        </div>
        <small class="muted">مظلّل: تمت الإجابة · نقطة: للمراجعة</small>
      </aside>
    </div>
  </div>
</template>
