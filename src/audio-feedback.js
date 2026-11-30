import { feedback } from './audio-policy.js'
import { createAudioPlayer } from './audio-player.js'

const effects=import.meta.glob('./assets/audio/effects/*.mp3',{eager:true,query:'?url',import:'default'})
const voices=import.meta.glob('./assets/audio/voices/*/*.mp3',{eager:true,query:'?url',import:'default'})
const effectFilenames={click:'button',lightApplause:'light-applause',encourage:'encouragement'}
const effectUrl=effect=>effects[`./assets/audio/effects/${effectFilenames[effect] || effect}.mp3`]
const voiceUrl=(voice,tier)=>voices[`./assets/audio/voices/${voice}/${tier}.mp3`]
const effectTrack=effect=>({kind:'effect',url:effectUrl(effect)})
const voiceTrack=(voice,tier)=>({kind:'voice',url:voiceUrl(voice,tier)})

export const voiceAvailability=Object.fromEntries(['male','female'].map(voice=>[
  voice,Object.keys(feedback).every(tier=>Boolean(voiceUrl(voice,tier)))
]))
export const effectAvailability=Object.fromEntries(
  ['click','transition','finish','applause','lightApplause','success','surprise','encourage','calm']
    .map(effect=>[effect,Boolean(effectUrl(effect))])
)

export function makeAudioFeedback(onError) {
  const player=createAudioPlayer({onError})
  let settings
  let warmedVoice
  function configure(next) {
    settings=next
    player.configure(next)
    if (!next.sound) warmedVoice=undefined
  }
  function unlock() {
    if (!settings?.sound) return
    void player.unlock().then(ready=>{
      if (!ready || !settings?.sound || warmedVoice===settings.voice) return
      warmedVoice=settings.voice
      void player.preload([
        effectUrl('click'),effectUrl('transition'),effectUrl('finish'),
        ...Object.values(effects),
        ...Object.keys(feedback).map(tier=>voiceUrl(settings.voice,tier))
      ])
    })
  }
  function ui(key) {
    if (!settings?.sound || !settings[key]) return
    void player.play(key,[effectTrack(key)])
  }
  function preview({kind,effect,voice}) {
    if (!settings?.sound) return
    const track=kind==='voice'?voiceTrack(voice,'excellent'):effectTrack(effect)
    if (!track.url) {
      onError('المقطع المطلوب غير متوفر في هذه النسخة.')
      return
    }
    unlock()
    void player.play('preview',[track])
  }
  function result(tier,{finish=false}={}) {
    if (!settings?.sound) return
    const entry=settings.scoreSound?feedback[tier]:null
    const tracks=finish && settings.finish?[{...effectTrack('finish'),option:'finish'}]:[]
    if (entry) {
      tracks.push(...entry.effects.map(effectTrack))
      if (settings.voiceEnabled) tracks.push(voiceTrack(settings.voice,tier))
    }
    void player.play(entry?'result':'finish',tracks)
  }
  return {configure,unlock,ui,preview,result,stop:player.stop}
}
