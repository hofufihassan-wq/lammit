const known={
  male:/maged|tarik|amr|majid|bassel|georges/i,
  female:/laila|mariam|meryem|salma|hana|fatima|zeina|hoda/i
}
export function selectDeviceVoices(voices) {
  const arabic=voices.filter(voice=>voice.localService && /^ar(?:[-_]|$)/i.test(voice.lang))
  return {
    male:arabic.find(voice=>known.male.test(voice.name)),
    female:arabic.find(voice=>known.female.test(voice.name)),
    device:arabic.find(voice=>voice.default) || arabic[0]
  }
}

export function deviceSpeech(voice,text,volume) {
  const utterance=new SpeechSynthesisUtterance(text)
  utterance.voice=voice
  utterance.lang=voice.lang
  utterance.volume=volume
  utterance.rate=.94
  let timer
  let finish
  const done=new Promise((resolve,reject)=>{
    finish=(error)=>{
      clearTimeout(timer)
      utterance.onend=utterance.onerror=null
      if (error) reject(error)
      else resolve()
    }
    utterance.onend=()=>finish()
    utterance.onerror=()=>finish(new Error('Device speech failed'))
    timer=setTimeout(()=>{
      speechSynthesis.cancel()
      finish(new Error('Device speech timed out'))
    },12000)
    try {speechSynthesis.speak(utterance)}
    catch (error) {finish(error)}
  })
  return {done,stop:()=>{finish();speechSynthesis.cancel()}}
}
