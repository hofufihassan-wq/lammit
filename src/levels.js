import { isHexColor } from './appearance.js'
import { libraryIcons } from './library-icons.js'
import { summary, validTimestamp } from './model.js'
import { mathTables } from './quiz-selection.js'

export const timePresets=[0,1,3,5,10,15,30]
export const maxSpeedSeconds=3600
export const validTestSeconds=value=>Number.isSafeInteger(value) && value>=0 && validTimestamp(Date.now()+value*1000)

export function timeFields(total=0) {
  return {
    timeMinutes:Math.floor(total/60),
    timeSeconds:total%60,
    timeCustom:!timePresets.some(minutes=>minutes*60===total)
  }
}

export function quizTime(form) {
  const minutes=Number(form.timeMinutes), seconds=Number(form.timeSeconds)
  return Number.isInteger(minutes) && minutes>=0 && Number.isInteger(seconds) && seconds>=0 && seconds<60
    ? 60*minutes+seconds : NaN
}

export function quizCount(form,questionCount) {
  return form.size==='all' ? questionCount : Number(form.size==='custom' ? form.custom : form.size)
}

const strings=values=>Array.isArray(values) ? [...new Set(values.filter(key=>typeof key==='string' && key))] : []

export function cleanLevelInfo(value) {
  if (typeof value?.id!=='string' || !value.id || typeof value.name!=='string' || !value.name.trim()) return null
  return {
    id:value.id,
    name:value.name.trim().slice(0,80),
    pass:Number.isInteger(value.pass) && value.pass>=1 && value.pass<=100 ? value.pass : 75,
    reward:typeof value.reward==='string' ? value.reward.trim().slice(0,120) : ''
  }
}

export function cleanLevel(value) {
  const info=cleanLevelInfo(value)
  if (!info) return null
  const ids=strings(value.ids)
  const exact=Object.fromEntries(ids.filter(key=>Array.isArray(value.exact?.[key])).map(key=>[key,strings(value.exact[key])]))
  return {
    ...info,
    description:typeof value.description==='string' ? value.description.trim().slice(0,240) : '',
    color:isHexColor(value.color) ? value.color : '',
    icon:libraryIcons.some(icon=>icon.key===value.icon) ? value.icon : '',
    ids, exact, mathSelection:{tablesByOperation:mathTables(value.mathSelection)},
    questionType:['choice','boolean','text'].includes(value.questionType) ? value.questionType : '',
    count:Number.isInteger(value.count) && value.count>0 ? value.count : 'all',
    time:validTestSeconds(value.time) ? value.time : 0,
    shuffle:value.shuffle===true, shuffleOptions:value.shuffleOptions===true,
    status:['archived','deleted'].includes(value.status) ? value.status : 'active'
  }
}

export function levelOutcome(result) {
  if (!result?.levelInfo) return null
  const totals=summary(result)
  if (totals.pending) return 'pending'
  return totals.possible>0 && totals.points/totals.possible+Number.EPSILON>=result.levelInfo.pass/100 ? 'passed' : 'failed'
}

export function passedLevels(results,participantId) {
  if (!participantId) return new Set()
  return new Set(results.filter(result=>result.participantId===participantId && levelOutcome(result)==='passed')
    .map(result=>result.levelInfo.id))
}

export function requiredLevel(levels,levelId,passed) {
  const active=levels.filter(level=>level.status==='active')
  const index=active.findIndex(level=>level.id===levelId)
  const previous=index>0 ? active[index-1] : null
  return previous && !passed.has(previous.id) && !passed.has(levelId) ? previous : null
}
