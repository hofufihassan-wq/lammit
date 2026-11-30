<script setup>
import { ref } from 'vue'
import { Plus, Trash2, Eye, Save } from '@lucide/vue'
import { choice, copy, labels, question, valid } from './model'
import { imageFile } from './storage'
const props = defineProps({ initial:Object })
const emit = defineEmits(['save','close'])
const form = ref(props.initial ? copy(props.initial) : question())
const preview = ref(false)
const error = ref('')
function changeType(event) {
  const next = question(event.target.value)
  const {id,text,image,points,note,explanation} = form.value
  form.value = {...next,id,text,image,points,note,explanation}
}
async function attach(event,target) {
  try { target.image = await imageFile(event.target.files[0]); error.value = '' }
  catch (err) { error.value = err.message }
}
function commit(again) {
  if (!valid(form.value)) { error.value = 'أكمل نص السؤال والإجابة الصحيحة والدرجة.'; return }
  emit('save',copy(form.value),again)
  if (again) { form.value = question(form.value.type); preview.value = false; error.value = '' }
}
</script>

<template>
  <form class="stack" @submit.prevent="commit(false)">
    <label>نوع السؤال<select :value="form.type" @change="changeType"><option v-for="(label,key) in labels" :key="key" :value="key">{{label}}</option></select></label>
    <label>نص السؤال<textarea v-model="form.text" rows="3" placeholder="اكتب نص السؤال" required /></label>
    <label>صورة السؤال <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" @change="attach($event,form)"></label>
    <div v-if="form.image" class="row"><img class="attachment" :src="form.image" alt="صورة السؤال"><button type="button" @click="form.image=''">إزالة الصورة</button></div>
    <template v-if="form.type==='text'">
      <label class="check"><input v-model="form.manual" type="checkbox">يتطلب تصحيحًا يدويًا</label>
      <label class="check"><input v-model="form.flexible" type="checkbox">تجاهل التشكيل واختلاف أشكال الحروف</label>
      <div v-for="(_,i) in form.accepted" :key="i" class="row">
        <label class="grow">الإجابة المقبولة {{i+1}}<input v-model="form.accepted[i]"></label>
        <button v-if="form.accepted.length>1" type="button" aria-label="حذف إجابة" @click="form.accepted.splice(i,1)"><Trash2 :size="17"/></button>
      </div>
      <button type="button" @click="form.accepted.push('')"><Plus :size="17"/> إضافة إجابة مقبولة</button>
    </template>
    <template v-else>
      <fieldset><legend>الخيارات والإجابة الصحيحة</legend>
        <div v-for="(o,i) in form.options" :key="o.id" class="option-edit">
          <label class="check"><input v-model="form.correct" type="radio" name="correct" :value="o.id"> صحيح</label>
          <label>الخيار {{i+1}} <input v-model="o.text" :readonly="form.type==='boolean'"></label>
          <label v-if="form.type==='choice'">صورة الخيار <input type="file" accept="image/*" @change="attach($event,o)"></label>
          <button v-if="form.type==='choice' && form.options.length>2" type="button" aria-label="حذف خيار" @click="form.options.splice(i,1)"><Trash2 :size="17"/></button>
          <div v-if="o.image" class="row"><img class="attachment" :src="o.image" alt="صورة الخيار"><button type="button" @click="o.image=''">إزالة الصورة</button></div>
        </div>
        <button v-if="form.type==='choice' && form.options.length<6" type="button" @click="form.options.push(choice())"><Plus :size="17"/> إضافة خيار</button>
      </fieldset>
    </template>
    <label>الدرجة<input v-model.number="form.points" type="number" min="0.01" step="any" required></label>
    <label>شرح الإجابة<textarea v-model="form.explanation" rows="2" /></label>
    <label>ملاحظة خاصة<input v-model="form.note"></label>
    <p v-if="error" class="error" role="alert">{{error}}</p>
    <div v-if="preview" class="panel stack">
      <strong>{{form.text || 'نص السؤال'}}</strong>
      <img v-if="form.image" class="attachment" :src="form.image" alt="صورة السؤال">
      <input v-if="form.type==='text'" placeholder="اكتب إجابتك هنا">
      <div v-for="o in form.options" :key="o.id">{{o.text}}<img v-if="o.image" class="attachment" :src="o.image" alt="صورة الخيار"></div>
    </div>
    <div class="row wrap">
      <button class="primary" type="submit"><Save :size="17"/> حفظ السؤال</button>
      <button type="button" @click="commit(true)">حفظ وإضافة سؤال آخر</button>
      <button type="button" @click="preview=!preview"><Eye :size="17"/> معاينة السؤال</button>
      <button type="button" @click="emit('close')">إلغاء</button>
    </div>
  </form>
</template>
