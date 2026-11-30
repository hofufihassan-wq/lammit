import applause from './assets/audio/applause.mp3'
import hmm from './assets/audio/hmm.mp3'
import oh from './assets/audio/oh.mp3'

const sounds={100:applause,50:hmm,0:oh}
const buffers=new Map()
let context

function audioContext() {
  const Audio=window.AudioContext || window.webkitAudioContext
  if (!Audio) return null
  context ||= new Audio()
  if (context.state==='suspended') void context.resume().catch(()=>{})
  return context
}
function load(audio,score) {
  if (!buffers.has(score)) {
    buffers.set(score,fetch(sounds[score]).then(response=>{
      if (!response.ok) throw new Error('Audio unavailable')
      return response.arrayBuffer()
    }).then(bytes=>audio.decodeAudioData(bytes)).catch(()=>{
      buffers.delete(score)
      return null
    }))
  }
  return buffers.get(score)
}
export function prepareScoreAudio() {
  const audio=audioContext()
  if (audio) for (const score of [100,50,0]) void load(audio,score)
}
export async function playScoreAudio(score,volume) {
  if (!(score in sounds) || !volume) return
  const audio=audioContext()
  if (!audio) return
  const buffer=await load(audio,score)
  if (!buffer || audio.state!=='running') return
  const source=audio.createBufferSource()
  const gain=audio.createGain()
  source.buffer=buffer
  gain.gain.value=volume/100
  source.connect(gain)
  gain.connect(audio.destination)
  source.start()
}
export function playTone(key,volume) {
  if (!volume) return
  const audio=audioContext()
  if (!audio) return
  const tone=audio.createOscillator(), gain=audio.createGain()
  const time=audio.currentTime
  tone.frequency.value={click:480,transition:550,finish:660}[key]
  gain.gain.setValueAtTime(Math.max(volume/1000,0.001),time)
  gain.gain.exponentialRampToValueAtTime(0.001,time+0.1)
  tone.connect(gain)
  gain.connect(audio.destination)
  tone.start()
  tone.stop(time+0.11)
}
