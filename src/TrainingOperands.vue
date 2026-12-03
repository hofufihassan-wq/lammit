<script setup>
import { computed } from 'vue'

defineProps({label:String})
const value=defineModel({type:String,required:true})
const range=computed(()=>value.value.includes('..'))
const bounds=computed(()=>value.value.split('..',2))
function setBound(index,next) {
  const values=[...bounds.value]
  values[index]=next
  value.value=values.join('..')
}
</script>

<template>
  <fieldset class="stack">
    <legend>{{label}}</legend>
    <label>طريقة التحديد
      <select :value="range?'range':'list'" @change="value=$event.target.value==='range'?'1..10':''">
        <option value="range">نطاق متصل</option><option value="list">أرقام متفرقة</option>
      </select>
    </label>
    <div v-if="range" class="row wrap">
      <label class="grow">من<input :value="bounds[0]" inputmode="decimal" dir="ltr" @input="setBound(0,$event.target.value)"></label>
      <label class="grow">إلى<input :value="bounds[1]" inputmode="decimal" dir="ltr" @input="setBound(1,$event.target.value)"></label>
    </div>
    <label v-else>الأرقام<input v-model="value" dir="ltr" placeholder="2 5 7"></label>
  </fieldset>
</template>
