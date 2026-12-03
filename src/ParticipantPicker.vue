<script setup>
import { computed, nextTick, ref } from 'vue'
import { Check, ImagePlus, UserRound, UserRoundPlus } from '@lucide/vue'
import { imageFile } from './storage.js'

const props = defineProps({
  form:{type:Object,required:true},
  participants:{type:Array,required:true}
})
const emit = defineEmits(['choose'])
const adding = ref(false)
const nameInput = ref(null)
const imageError = ref('')
let imageRequest = 0

const showFields = computed(() => adding.value || !props.participants.length ||
  !props.participants.some(participant=>participant.id===props.form.participantId))

function choose(participant) {
  imageRequest++
  imageError.value=''
  adding.value=false
  emit('choose',participant)
}
async function add() {
  if (!adding.value) {
    imageRequest++
    imageError.value=''
    props.form.participantId=''
    props.form.name=''
    props.form.image=''
    adding.value=true
  }
  await nextTick()
  nameInput.value?.focus()
}
async function attach(event) {
  const input=event.target
  const file=input.files[0]
  if (!file) return
  const request=++imageRequest
  imageError.value=''
  try {
    const image=await imageFile(file)
    if (request===imageRequest) props.form.image=image
  } catch (error) {
    if (request===imageRequest) imageError.value=error.message || 'تعذّرت قراءة الصورة.'
  } finally {
    input.value=''
  }
}
function removeImage() {
  imageRequest++
  props.form.image=''
  imageError.value=''
}
</script>

<template>
  <div class="participant-picker stack">
    <div v-if="participants.length" class="participant-grid" role="group" aria-label="المتسابقون المحفوظون">
      <button v-for="participant in participants" :key="participant.id" type="button" class="participant-card"
        :class="{selected:!showFields && form.participantId===participant.id}"
        :aria-pressed="!showFields && form.participantId===participant.id" @click="choose(participant)">
        <img v-if="participant.avatar" class="participant-photo" :src="participant.avatar" alt="">
        <span v-else class="participant-avatar" aria-hidden="true"><UserRound :size="20"/></span>
        <span class="participant-name" dir="auto">{{participant.name}}</span>
        <Check v-if="!showFields && form.participantId===participant.id" class="participant-check" :size="16" aria-hidden="true"/>
      </button>
      <button type="button" class="participant-card add-card" :class="{selected:showFields}" :aria-pressed="showFields" @click="add">
        <span class="participant-avatar" aria-hidden="true"><UserRoundPlus :size="20"/></span>
        <span class="participant-name">متسابق جديد</span>
      </button>
    </div>

    <div v-if="showFields" class="participant-fields stack">
      <label>اسم المتسابق<input ref="nameInput" v-model="form.name" dir="auto" required autocomplete="off" placeholder="اكتب الاسم"></label>
      <div class="row wrap">
        <img v-if="form.image" class="participant-photo" :src="form.image" alt="صورة المتسابق">
        <label class="button participant-upload">
          <ImagePlus :size="17" aria-hidden="true"/> صورة شخصية (اختياري)
          <input type="file" class="sr-only" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" @change="attach">
        </label>
        <button v-if="form.image" type="button" class="participant-upload" @click="removeImage">إزالة الصورة</button>
      </div>
      <p v-if="imageError" class="error" role="alert">{{imageError}}</p>
    </div>
  </div>
</template>

<style scoped>
.participant-picker {gap:.8rem}
.participant-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:.5rem}
.participant-card {display:flex;justify-content:flex-start;gap:.55rem;min-width:0;min-height:58px;padding:.5rem .6rem;text-align:start}
.participant-card.add-card:not(.selected) {border-style:dashed;color:var(--accent-text)}
.participant-avatar,.participant-photo {width:36px;height:36px;border-radius:11px;flex:none}
.participant-avatar {display:grid;place-items:center;color:var(--accent-text);background:color-mix(in srgb,var(--accent) 14%,var(--card))}
.participant-photo {object-fit:cover}
.participant-name {flex:1;min-width:0;overflow-wrap:anywhere}
.participant-check {color:var(--accent-text)}
.participant-fields {gap:.65rem}
.participant-grid + .participant-fields {border:1px solid var(--border);border-radius:12px;padding:.75rem;background:color-mix(in srgb,var(--field) 45%,var(--card))}
.participant-upload {min-height:38px;padding:.4rem .65rem;font-size:.9rem}
</style>
