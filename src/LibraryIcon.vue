<script setup>
import { computed } from 'vue'
import { findLibraryIcon } from './library-icons.js'

const props = defineProps({
  name: {type: String, default: 'book'},
  color: {type: String, default: ''},
  compact: Boolean
})
const icon = computed(() => findLibraryIcon(props.name))
const tint = computed(() => /^#[0-9a-f]{6}$/i.test(props.color) ? props.color : icon.value.color)
</script>

<template>
  <span class="library-emblem" :class="{compact}" :style="{'--emblem-tint':tint}" aria-hidden="true">
    <svg viewBox="0 0 48 48" focusable="false">
      <g v-if="icon.key==='book'">
        <path class="emblem-shade" d="M5 13h12c3 0 5.5 1 7 3 1.5-2 4-3 7-3h12v26H31c-3.1 0-5.4.7-7 2.1-1.7-1.4-4-2.1-7-2.1H5Z"/>
        <path class="emblem-light" d="M8 8h9c3.4 0 5.5 1 7 3.2C25.5 9 27.6 8 31 8h9v25h-9c-3.5 0-5.6 1-7 3.2-1.4-2.2-3.5-3.2-7-3.2H8Z"/>
        <path class="emblem-line" d="M24 12v21M13 17h5m-5 6h5m12-6h5m-5 6h5"/>
      </g>
      <g v-else-if="icon.key==='layers'">
        <path class="emblem-shade" d="m5 31 18-8a2 2 0 0 1 2 0l18 8a2 2 0 0 1 0 3.6l-18 8a2 2 0 0 1-2 0l-18-8A2 2 0 0 1 5 31Z"/>
        <path class="emblem-mid" d="m5 22 18-8a2 2 0 0 1 2 0l18 8a2 2 0 0 1 0 3.6l-18 8a2 2 0 0 1-2 0l-18-8A2 2 0 0 1 5 22Z"/>
        <path class="emblem-light" d="m5 13 18-8a2 2 0 0 1 2 0l18 8a2 2 0 0 1 0 3.6l-18 8a2 2 0 0 1-2 0l-18-8A2 2 0 0 1 5 13Z"/>
      </g>
      <g v-else-if="icon.key==='study'">
        <path class="emblem-mid" d="M11 22h26v11c0 4-7 7-13 7s-13-3-13-7Z"/>
        <path class="emblem-light" d="m4 15 19-8a2 2 0 0 1 2 0l19 8a2 2 0 0 1 0 3.6l-19 8a2 2 0 0 1-2 0l-19-8A2 2 0 0 1 4 15Z"/>
        <path d="m27 16 13 5v10" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path class="emblem-light" d="M40 29a2 2 0 0 1 2 2v5h-4v-5a2 2 0 0 1 2-2Z"/>
      </g>
      <g v-else-if="icon.key==='target'">
        <circle class="emblem-light" cx="22" cy="26" r="17"/>
        <circle class="emblem-mid" cx="22" cy="26" r="12"/>
        <circle class="emblem-light" cx="22" cy="26" r="7"/>
        <circle class="emblem-shade" cx="22" cy="26" r="3"/>
        <path class="emblem-shade" d="m36 6-7 7 1 5-9 8 2 2 9-9 5 1 7-7-6-1Z"/>
        <path class="emblem-light" d="m36 6-7 7 2 4 5-5 2 1-5 6 4 1 7-7-6-1Z"/>
      </g>
      <g v-else-if="icon.key==='calculator'">
        <rect class="emblem-light" x="10" y="5" width="28" height="38" rx="6"/>
        <rect class="emblem-shade" x="15" y="10" width="18" height="9" rx="2"/>
        <path class="emblem-line" d="M18 25h3m6 0h3m-12 5h3m6 0h3m-12 5h3m6 0h3"/>
      </g>
      <g v-else-if="icon.key==='globe'">
        <circle class="emblem-light" cx="24" cy="24" r="19"/>
        <path class="emblem-mid" d="m11 13 5 1 4-3 5 2-3 4-4 1-2 4 3 2 4-1 3 4 3 2-2 8-4 3-3-7-3-3-2-6-4-3-3 1a17 17 0 0 1 3-9Zm20-4 7 3 4 7-5 4-4-5-5-1Z"/>
        <path class="emblem-line" d="M7 30c6 2 12 3 19 3 5 0 10-.6 15-2"/>
      </g>
      <g v-else-if="icon.key==='science'">
        <path class="emblem-light" d="M17 7a2 2 0 0 1 2-2h10a2 2 0 0 1 0 4v8l10 16a6 6 0 0 1-5 10H14a6 6 0 0 1-5-10l10-16V9a2 2 0 0 1-2-2Z"/>
        <path class="emblem-mid" d="M15 29c3-1 6-1 9 0s6 1 9 0l4 7a3 3 0 0 1-3 4H14a3 3 0 0 1-3-4Z"/>
        <circle class="emblem-shade" cx="22" cy="34" r="2"/>
        <circle class="emblem-shade" cx="28" cy="24" r="2"/>
      </g>
      <g v-else-if="icon.key==='language'">
        <path class="emblem-mid" d="M20 17h18a6 6 0 0 1 6 6v9a6 6 0 0 1-6 6h-2v5l-7-5h-9a6 6 0 0 1-6-6v-9a6 6 0 0 1 6-6Z"/>
        <path class="emblem-light" d="M10 6h19a6 6 0 0 1 6 6v11a6 6 0 0 1-6 6H17l-7 5v-5a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6Z"/>
        <path class="emblem-line" d="M11 21h13a3 3 0 0 0 3-3v-2m-8 0c-1-2-4-2-5 0"/>
        <circle class="emblem-shade" cx="20" cy="25" r="1.2"/>
      </g>
      <g v-else-if="icon.key==='star'">
        <path class="emblem-shade" d="m24 7 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z"/>
        <path class="emblem-light" d="M22.2 6.1a2 2 0 0 1 3.6 0L31 16l11 1.6a2 2 0 0 1 1.1 3.4l-8 7.5L37 39a2 2 0 0 1-2.9 2.1L24 36l-10.1 5.1A2 2 0 0 1 11 39l1.9-10.5L5 21a2 2 0 0 1 1.1-3.4L17 16Z"/>
        <path class="emblem-mid" d="m24 14 3.3 6.8 7.6 1.1-5.5 5.4 1.3 7.5L24 31.2l-6.7 3.6 1.3-7.5-5.5-5.4 7.6-1.1Z"/>
      </g>
      <g v-else-if="icon.key==='puzzle'">
        <path class="emblem-shade" d="M9 12h11a5 5 0 1 1 8 0h11v10a5 5 0 1 1 0 8v11H28a5 5 0 1 0-8 0H9V30a5 5 0 1 0 0-8Z" transform="translate(-1 1)"/>
        <path class="emblem-light" d="M8 10h11a5 5 0 1 1 8 0h11v10a5 5 0 1 1 0 8v11H27a5 5 0 1 0-8 0H8V28a5 5 0 1 0 0-8Z"/>
      </g>
      <g v-else-if="icon.key==='history'">
        <path class="emblem-light" d="M8 36h27a4 4 0 0 1 4 4v2H4v-2a4 4 0 0 1 4-4Zm-3-20L21 6a2 2 0 0 1 2 0l16 10v4H5Zm3 8h5v9H8zm11 0h5v9h-5zm11 0h5v9h-5z"/>
        <path class="emblem-shade" d="M5 18h34v4H5zM13 32h19v4H13z"/>
        <circle class="emblem-shade" cx="22" cy="14" r="2.5"/>
      </g>
      <g v-else>
        <path class="emblem-mid" d="M7 10h11v16h-3a10 10 0 0 1-10-10v-4a2 2 0 0 1 2-2Zm23 0h11a2 2 0 0 1 2 2v4a10 10 0 0 1-10 10h-3Z"/>
        <path class="emblem-shade" d="M21 27h6v10h5a3 3 0 0 1 3 3v2H13v-2a3 3 0 0 1 3-3h5Z"/>
        <path class="emblem-light" d="M12 6h24v13a12 12 0 0 1-24 0Z"/>
        <path class="emblem-mid" d="m24 10 1.5 3.2 3.5.4-2.6 2.5.7 3.5-3.1-1.7-3.1 1.7.7-3.5-2.6-2.5 3.5-.4Z"/>
      </g>
    </svg>
  </span>
</template>

<style scoped>
.library-emblem {
  --emblem-light: color-mix(in srgb, var(--emblem-tint) 16%, white);
  --emblem-mid: color-mix(in srgb, var(--emblem-tint) 65%, white);
  --emblem-shade: color-mix(in srgb, var(--emblem-tint) 62%, #201642);
  display: inline-grid;
  flex: 0 0 auto;
  place-items: center;
  width: 3.5rem;
  aspect-ratio: 1;
  border-radius: 31%;
  border: 1px solid color-mix(in srgb, var(--emblem-tint) 78%, white);
  background: linear-gradient(145deg, color-mix(in srgb, var(--emblem-tint) 82%, #f0eaff), color-mix(in srgb, var(--emblem-tint) 79%, #252144));
  box-shadow: inset 0 1px 1px #ffffff29, 0 4px 9px color-mix(in srgb, var(--emblem-tint) 25%, transparent);
}
.library-emblem.compact { width: 2.4rem; }
svg { width: 69%; height: auto; display: block; overflow: visible; filter: drop-shadow(0 2px 1px #180f4033); }
.emblem-light { fill: var(--emblem-light); }
.emblem-mid { fill: var(--emblem-mid); }
.emblem-shade { fill: var(--emblem-shade); }
.emblem-line { fill: none; stroke: var(--emblem-shade); stroke-linecap: round; stroke-width: 2.2; }
</style>
