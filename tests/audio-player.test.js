import assert from 'node:assert/strict'
import { test } from 'node:test'
import { audioDefaults, audioSettings, feedback, feedbackTier } from '../src/audio-policy.js'
import { createAudioPlayer } from '../src/audio-player.js'

const settings={...audioDefaults,sound:true,voiceVolume:65,effectsVolume:20}
const effect=url=>({kind:'effect',url})
const voice=url=>({kind:'voice',url})
const turn=()=>new Promise(resolve=>setImmediate(resolve))

test('result tiers handle exact boundaries, decimal scores, and pending grades without rounding',()=>{
  const cases=[
    [100,'perfect'],[99.999,'excellent'],[90,'excellent'],[89.999,'good'],[75,'good'],
    [74.999,'fair'],[50,'fair'],[49.999,'encourage'],[0.01,'encourage'],[0,'retry']
  ]
  for (const [points,tier] of cases) {
    assert.equal(feedbackTier({points,possible:100,pending:0}),tier)
    assert.ok(feedback[tier].phrase)
    assert.ok(feedback[tier].effects.length)
  }
  assert.equal(feedbackTier({points:0.09,possible:0.1,pending:0}),'excellent')
  assert.equal(feedbackTier({points:100,possible:100,pending:1}),null)
  assert.equal(feedbackTier({points:0,possible:0,pending:0}),null)
})
test('audio settings migrate the shared volume, clamp new levels, and retain switches',()=>{
  assert.deepEqual(audioSettings({volume:60,click:true,sound:true}),{
    ...audioDefaults,voiceVolume:60,effectsVolume:60,click:true,sound:true
  })
  assert.deepEqual(audioSettings({volume:60,voice:'female',voiceVolume:10,effectsVolume:-3}),{
    ...audioDefaults,voice:'female',voiceVolume:10,effectsVolume:0
  })
})

function setup({loadBytes=async url=>url}={}) {
  let resume
  const started=[], stopped=[], errors=[], fetches=[]
  const context={
    state:'suspended', currentTime:1, destination:{},
    resume:()=>new Promise(resolve=>{resume=()=>{ context.state='running'; resolve() }}),
    decodeAudioData:async data=>data,
    createGain() {
      const gain={value:0,setTargetAtTime:value=>{gain.value=value}}
      return {gain,connect(){},disconnect(){}}
    },
    createBufferSource() {
      const source={connect(gain){source.gain=gain.gain},disconnect(){},
        start(){started.push(source)}, stop(){stopped.push(source)}}
      return source
    }
  }
  const player=createAudioPlayer({
    createAudioContext:()=>context,
    loadBytes:async url=>{fetches.push(url); return loadBytes(url)},
    onError:message=>errors.push(message)
  })
  player.configure(settings)
  return {player,context,started,stopped,errors,fetches,resume:()=>resume()}
}

test('waits for gesture resume, plays effect before voice, and applies independent volumes live',async()=>{
  const {player,resume,started,fetches}=setup()
  await player.play('result',[effect('first')])
  assert.deepEqual(fetches,[])
  const unlock=player.unlock()
  const run=player.play('result',[effect('first'),voice('second')])
  await turn()
  assert.equal(started.length,0)
  resume()
  assert.equal(await unlock,true)
  await turn()
  assert.deepEqual(started.map(s=>s.buffer),['first'])
  assert.equal(started[0].gain.value,0.2)
  player.configure({...settings,effectsVolume:33})
  assert.equal(started[0].gain.value,0.33)
  started[0].onended()
  await turn()
  assert.deepEqual(started.map(s=>s.buffer),['first','second'])
  assert.equal(started[1].gain.value,0.65)
  started[1].onended()
  await run
})

test('prioritizes result over clicks and mute cancels the source and prevents the next clip',async()=>{
  const {player,resume,started,stopped}=setup()
  const unlock=player.unlock()
  resume()
  await unlock
  const run=player.play('result',[effect('applause'),voice('phrase')])
  await turn()
  await player.play('click',[effect('tap')])
  player.configure({...settings,sound:false})
  await run
  assert.deepEqual(started.map(s=>s.buffer),['applause'])
  assert.deepEqual(stopped,started)
})

test('failing files are retried and replacing a pending job never starts the old audio',async()=>{
  let complete, calls=0
  const {player,resume,started,errors}=setup({loadBytes:url=>{
    if (url==='slow') return new Promise(resolve=>{complete=()=>resolve('slow')})
    if (url==='bad' && ++calls===1) throw new Error('unavailable')
    return Promise.resolve(url)
  }})
  const unlock=player.unlock()
  resume()
  await unlock
  await player.play('preview',[effect('bad')])
  assert.equal(errors.length,1)
  const slow=player.play('preview',[effect('slow')])
  await turn()
  const next=player.play('preview',[effect('bad')])
  await turn()
  assert.deepEqual(started.map(s=>s.buffer),['bad'])
  complete()
  await slow
  assert.equal(started.length,1)
  started[0].onended()
  await next
})

test('falls back to an activated media element and stops it on interruption',async()=>{
  const media={playing:false,pause(){this.playing=false},play(){this.playing=true;return Promise.resolve()}}
  const player=createAudioPlayer({createAudioContext:()=>null,createMedia:()=>media})
  player.configure(settings)
  assert.equal(await player.unlock(),true)
  const run=player.play('preview',[voice('recorded.mp3')])
  assert.equal(media.src,'recorded.mp3')
  assert.equal(media.volume,.65)
  player.interrupt()
  await run
  assert.equal(media.playing,false)
})

test('an interrupted media activation cannot authorize a later attempt',async()=>{
  const finish=[]
  const media={pause(){},play(){return new Promise(resolve=>finish.push(resolve))}}
  const player=createAudioPlayer({createAudioContext:()=>null,createMedia:()=>media})
  player.configure(settings)
  const obsolete=player.unlock()
  player.interrupt()
  const next=player.unlock()
  finish[0]()
  assert.equal(await obsolete,false)
  finish[1]()
  assert.equal(await next,true)
  const play=player.play('preview',[voice('recorded.mp3')])
  assert.equal(media.src,'recorded.mp3')
  player.interrupt()
  finish[2]()
  await play
})

test('selects the playback audio session and handles callback-only decoding',async(t)=>{
  const audioSession={type:'auto'}
  Object.defineProperty(navigator,'audioSession',{value:audioSession,configurable:true})
  t.after(()=>delete navigator.audioSession)
  const {player,context,resume,started}=setup()
  context.decodeAudioData=(bytes,resolve)=>{queueMicrotask(()=>resolve(bytes))}
  const unlocking=player.unlock()
  assert.equal(audioSession.type,'playback')
  resume()
  assert.equal(await unlocking,true)
  const run=player.play('result',[effect('effect'),voice('voice')])
  await turn()
  assert.equal(started[0].buffer,'effect')
  started[0].onended()
  await turn()
  assert.equal(started[1].buffer,'voice')
  started[1].onended()
  await run
})
