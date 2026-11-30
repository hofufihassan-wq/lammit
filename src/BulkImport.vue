<script setup>
import { computed, ref } from 'vue'
import { columns, csv, previewQuestions, readQuestions, template } from './imports'
import { download } from './storage'
const props = defineProps({existing:Array})
const emit = defineEmits(['import'])
const input = ref('')
const file = ref(null)
const rows = ref(null)
const error = ref('')
const counts = computed(() => Object.fromEntries(['valid','incomplete','duplicate','error'].map(key => [key,rows.value?.filter(q => q.state===key).length || 0])))
const valid = computed(() => rows.value?.filter(q => q.state==='valid').map(x=>x.q) || [])
async function inspect() {
  error.value = ''
  rows.value = null
  try { rows.value = previewQuestions(await readQuestions({file:file.value,text:input.value}),props.existing) }
  catch (err) { error.value = err.message }
}
</script>
<template>
  <div class="stack">
    <p class="muted">الصق نص CSV أو JSON، أو اختر ملف CSV أو JSON أو Excel بصيغة XLSX. في الاختيار من متعدد افصل الخيارات بعلامة | واكتب ترتيب الإجابة بدءًا من 1.</p>
    <div class="row wrap"><button @click="download('questions.csv',csv([columns,...template]))">قالب CSV وExcel</button><button @click="download('questions.json',template.map(row=>Object.fromEntries(columns.map((key,i)=>[key,row[i]]))))">قالب JSON</button></div>
    <label>الملف<input type="file" accept=".json,.csv,.xlsx" @change="file=$event.target.files[0] || null; rows=null"></label>
    <label>النص<textarea v-model="input" rows="5" @input="rows=null"/></label>
    <button @click="inspect">معاينة الاستيراد</button>
    <p v-if="error" class="error">{{error}}</p>
    <template v-if="rows">
      <p>المكتشفة {{rows.length}} · الصالحة {{counts.valid}} · الناقصة {{counts.incomplete}} · المكررة {{counts.duplicate}} · الأخطاء {{counts.error}}</p>
      <ul class="import-list"><li v-for="(row,i) in rows" :key="i">{{row.name || 'سؤال '+(i+1)}} — {{row.reason || 'صالح'}}</li></ul>
      <button class="primary" :disabled="!valid.length" @click="emit('import',valid)">تأكيد استيراد {{valid.length}} سؤال</button>
    </template>
  </div>
</template>
