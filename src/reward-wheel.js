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
  if (result.wheel) return wheelOptions(result.wheel)
  if (settings.wheelPrizes) return wheelOptions(settings.wheelPrizes)
  return wheelOptions(rewardWheel(
    result.rewardText ?? settings.rewardText,
    settings.wheelSecond,
    settings.wheelChance
  ))
}

export function distributeOdds(prizes,total=100) {
  const sum=prizes.reduce((value,prize)=>value+prize.chance,0)
  let cumulative=0
  let allocated=0
  return prizes.map(prize=>{
    cumulative+=sum ? prize.chance/sum : 1/prizes.length
    const next=Math.round(cumulative*total)
    const chance=next-allocated
    allocated=next
    return {...prize,chance}
  })
}

export function wheelOptions(wheel) {
  if (Array.isArray(wheel) && wheel.length>=2) {
    return distributeOdds(wheel.map(prize=>({
      name:typeof prize?.name==='string' ? prize.name.slice(0,120) : '',
      chance:Number.isFinite(prize?.chance) ? cleanWheelChance(prize.chance) : 0
    })))
  }
  const {first,second,chance}=rewardWheel(wheel?.first,wheel?.second,wheel?.chance)
  return [{name:first,chance},{name:second,chance:100-chance}]
}

export function drawWheelPrize(prizes,draw=Math.random()) {
  let threshold=0
  return prizes.findIndex(prize=>{
    threshold+=prize.chance
    return draw<threshold/100
  })
}
