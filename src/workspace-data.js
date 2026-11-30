import { copy } from './model.js'
import { starterLibraries } from './starter-libraries.js'

export const starterVersion=1
const starterDate=Date.UTC(2026,10,30)
export const freshLibraries=()=>starterLibraries(starterDate)

export function mergeParticipants(...sources) {
  const participants=new Map()
  for (const list of sources) for (const item of list || []) {
    if (typeof item?.name!=='string' || !item.name.trim()) continue
    const name=item.name.trim().replace(/\s+/gu,' ')
    const key=name.toLocaleLowerCase('ar')
    participants.set(key,{name,avatar:typeof item.avatar==='string'?item.avatar:''})
  }
  return [...participants.values()]
}

export function snapshot(state) {
  return copy({
    starterVersion:state.starterVersion,
    libraries:state.libraries,
    results:state.results,
    participants:state.participants,
    settings:state.settings,
    active:state.active?.options.autosave ? state.active : null
  })
}
