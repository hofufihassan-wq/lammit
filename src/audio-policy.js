export const audioDefaults=Object.freeze({
  sound:false, voiceEnabled:true, voice:'male', voiceVolume:35, effectsVolume:35,
  click:false, transition:true, finish:true, scoreSound:true
})

const volume=(value,fallback)=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback
export function audioSettings(input) {
  const settings={...audioDefaults}
  for (const key of ['sound','voiceEnabled','click','transition','finish','scoreSound']) {
    if (typeof input?.[key]==='boolean') settings[key]=input[key]
  }
  if (['female','device'].includes(input?.voice)) settings.voice=input.voice
  settings.voiceVolume=volume(input?.voiceVolume,volume(input?.volume,audioDefaults.voiceVolume))
  settings.effectsVolume=volume(input?.effectsVolume,volume(input?.volume,audioDefaults.effectsVolume))
  return settings
}

export const feedback={
  perfect:{effects:['applause'],phrase:'ما شاء الله! إجاباتك كلها صحيحة!'},
  excellent:{effects:['applause','success'],phrase:'ممتاز! أداء رائع!'},
  good:{effects:['lightApplause'],phrase:'أحسنت، استمر!'},
  fair:{effects:['calm'],phrase:'جيد، لكن تقدر تقدم أفضل!'},
  encourage:{effects:['encourage'],phrase:'لا تستسلم، حاول مرة ثانية.'},
  retry:{effects:['surprise'],phrase:'أوه! خلنا نجرب من جديد.'}
}

export function feedbackTier({points,possible,pending}) {
  if (pending || !Number.isFinite(points) || !Number.isFinite(possible) || possible<=0) return null
  if (points<=0) return 'retry'
  if (points>=possible) return 'perfect'
  // A small tolerance absorbs floating-point noise without using the rounded UI percentage.
  const score=points/possible+Number.EPSILON*2
  if (score>=0.9) return 'excellent'
  if (score>=0.75) return 'good'
  return score>=0.5?'fair':'encourage'
}
