import { feedback } from './audio-policy.js'
import { createAudioPlayer } from './audio-player.js'

const effects=import.meta.glob('./assets/audio/effects/*.mp3',{eager:true,query:'?url',import:'default'})
const voices=import.meta.glob('./assets/audio/voices/*/*.mp3',{eager:true,query:'?url',import:'default'})
const effectFilenames={click:'button',lightApplause:'light-applause',encourage:'encouragement'}
const effectUrl=effect=>effects[`./assets/audio/effects/${effectFilenames[effect] || effect}.mp3`]
const voiceUrl=(tier,voice='male')=>voices[`./assets/audio/voices/${voice}/${tier}.mp3`]
const effectTrack=effect=>({kind:'effect',url:effectUrl(effect)})


export const narrationAvailable=Object.keys(feedback).every(tier=>Boolean(voiceUrl(tier)))
export const femaleAvailable=Object.keys(feedback).every(tier=>Boolean(voiceUrl(tier,'female')))
export const effectAvailability=Object.fromEntries(
  ['click','transition','finish','applause','lightApplause','success','surprise','encourage','calm']
    .map(effect=>[effect,Boolean(effectUrl(effect))])
)

export function makeAudioFeedback(onError) {
  const player=createAudioPlayer({onError})
  let settings
  let warmed=false
  const voiceTrack=tier=>({kind:'voice',url:voiceUrl(tier,settings.voice) || voiceUrl(tier)})
  function configure(next) {
    if (settings?.voice!==next.voice) warmed=false
    settings=next
    player.configure(next)
    if (!next.sound) warmed=false
  }
  function unlock() {
    if (!settings?.sound) return
    void player.unlock().then(ready=>{
      if (!ready || !settings?.sound || warmed) return
      warmed=true
      void player.preload([
        effectUrl('click'),effectUrl('transition'),effectUrl('finish'),
        ...Object.values(effects),
        ...Object.keys(feedback).map(tier=>voiceTrack(tier).url)
      ])
    })
  }
  function ui(key) {
    if (!settings?.sound || !settings[key] || globalThis.document?.hidden) return
    void player.play(key,[effectTrack(key)])
  }
  function preview({kind,effect}) {
    if (!settings?.sound) return
    const track=kind==='voice'?voiceTrack('excellent'):effectTrack(effect)
    if (!track.url) {
      onError('المقطع المطلوب غير متوفر في هذه النسخة.')
      return
    }
    unlock()
    void player.play('preview',[track])
  }
  function result(tier,{finish=false}={}) {
    if (!settings?.sound || globalThis.document?.hidden) return
    const entry=settings.scoreSound?feedback[tier]:null
    const tracks=finish && settings.finish?[{...effectTrack('finish'),option:'finish'}]:[]
    if (entry) {
      tracks.push(...entry.effects.map(effectTrack))
      if (settings.voiceEnabled) tracks.push(voiceTrack(tier))
    }
    void player.play(entry?'result':'finish',tracks)
  }
  return {configure,unlock,ui,preview,result,interrupt:player.interrupt,dispose:player.interrupt}
}
