import { copy, id } from './model.js'
import { starterLibraries } from './starter-libraries.js'

export const starterVersion=1
const starterDate=Date.UTC(2026,10,30)
export const freshLibraries=()=>starterLibraries(starterDate)

export function mergeParticipants(...sources) {
  const participants=new Map()
  for (const list of sources) for (const item of list || []) {
    if (typeof item?.name!=='string' || !item.name.trim()) continue
    const key=typeof item.id==='string' && item.id ? item.id : id()
    participants.set(key,{id:key,name:item.name.trim().replace(/\s+/gu,' '),
      avatar:typeof item.avatar==='string' ? item.avatar : '',archived:item.archived===true})
  }
  return [...participants.values()]
}

export function migrateParticipants(data) {
  const participants=mergeParticipants(data.participants)
  const byName=new Map()
  for (const person of participants) {
    const name=person.name.toLocaleLowerCase('ar')
    if (!byName.has(name)) byName.set(name,[])
    byName.get(name).push(person)
  }
  function attach(run) {
    if (!run || run.participantId || typeof run.name!=='string') return run
    const name=run.name.trim().replace(/\s+/gu,' ')
    const avatar=run.avatar || ''
    const key=name.toLocaleLowerCase('ar')
    const candidates=byName.get(key) || []
    let person=candidates.find(item=>item.avatar===avatar) || (!avatar && candidates.length===1 ? candidates[0] : null)
    if (!person) {
      person={id:id(),name,avatar,archived:false}
      participants.push(person)
      byName.set(key,[...candidates,person])
    }
    return {...run,participantId:person.id}
  }
  return {participants,results:(data.results || []).map(attach),active:attach(data.active) || null}
}

export function uniqueIds(items) {
  return Array.isArray(items) && items.every(item=>typeof item?.id==='string' && item.id.length>0 &&
    !['__proto__','constructor','prototype'].includes(item.id)) && new Set(items.map(item=>item.id)).size===items.length
}

export function snapshot(state) {
  return copy({
    starterVersion:state.starterVersion, participantVersion:1,
    libraries:state.libraries,
    libraryTrash:state.libraryTrash || [],
    trainingTemplates:state.trainingTemplates || [],
    levels:state.levels || [],
    results:state.results,
    participants:state.participants,
    settings:state.settings,
    active:state.active?.options.autosave ? state.active : null
  })
}
