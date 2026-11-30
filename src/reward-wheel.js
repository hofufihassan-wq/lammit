export const defaultWheelChance = 50

export function cleanWheelChance(value) {
  return Number.isFinite(value) ? Math.max(0,Math.min(100,Math.round(value))) : defaultWheelChance
}

export function rewardWheel(first,second,chance) {
  return {
    first:typeof first==='string' ? first.slice(0,120).trim() : '',
    second:typeof second==='string' ? second.slice(0,120).trim() : '',
    chance:cleanWheelChance(chance)
  }
}

export function resultWheel(result,settings) {
  return rewardWheel(
    result.wheel?.first ?? result.rewardText ?? settings.rewardText,
    result.wheel?.second ?? settings.wheelSecond,
    result.wheel?.chance ?? settings.wheelChance
  )
}

export function wheelWinner(chance,draw=Math.random()) {
  return draw<chance/100 ? 0 : 1
}
