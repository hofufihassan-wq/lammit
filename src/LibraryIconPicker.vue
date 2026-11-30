<script setup>
import { computed } from 'vue'
import LibraryIcon from './LibraryIcon.vue'
import { findLibraryIcon, libraryIcons } from './library-icons.js'

const props = defineProps({color:{type:String,default:''}})
const model = defineModel({type:String,default:'book'})
const selected = computed(() => findLibraryIcon(model.value))
</script>

<template>
  <fieldset class="library-icon-picker">
    <legend>أيقونة المكتبة</legend>
    <div class="emblem-preview">
      <LibraryIcon :name="selected.key" :color="props.color" />
      <span><strong>{{selected.label}}</strong><small>معاينة أيقونة المكتبة</small></span>
    </div>
    <div class="emblem-options">
      <label v-for="icon in libraryIcons" :key="icon.key" class="emblem-choice" :class="{chosen:selected.key===icon.key}">
        <input type="radio" name="library-emblem" :value="icon.key" :checked="selected.key===icon.key" @change="model=icon.key">
        <LibraryIcon :name="icon.key" :color="selected.key===icon.key ? props.color : ''" compact />
        <span>{{icon.label}}</span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.library-icon-picker {
  display: grid;
  gap: .75rem;
  margin: 0;
  padding: .75rem;
  border: 1px solid var(--border);
  border-radius: 1rem;
  min-inline-size: 0;
}
.library-icon-picker legend { padding-inline: .3rem; font-weight: 700; }
.emblem-preview {
  display: flex;
  align-items: center;
  gap: .8rem;
  padding: .7rem .8rem;
  background: var(--field);
  border-radius: .8rem;
}
.emblem-preview strong, .emblem-preview small { display: block; }
.emblem-preview small { color: var(--muted); }
.emblem-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(4.65rem, 100%), 1fr));
  gap: .4rem;
}
.emblem-choice {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: .4rem;
  padding: .5rem .2rem .4rem;
  border-radius: .75rem;
  border: 1px solid var(--border);
  font-size: .82rem;
  text-align: center;
  line-height: 1.15;
  cursor: pointer;
}
.emblem-choice:hover, .emblem-choice.chosen { border-color: var(--control-accent); background: color-mix(in srgb, var(--accent) 11%, var(--card)); }
.emblem-choice:has(input:focus-visible) { outline: .15rem solid var(--control-accent); outline-offset: .12rem; }
.emblem-choice input {
  z-index: 1;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
</style>
