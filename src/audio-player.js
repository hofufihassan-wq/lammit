const waits={resume:2500,fetch:10000,decode:10000}
const priorities={click:0,transition:1,finish:2,preview:3,result:4}

async function withTimeout(work,ms,onTimeout) {
  let timeout
  try {
    return await Promise.race([work,new Promise((_,reject)=>{
      timeout=setTimeout(()=>{
        onTimeout?.()
        reject(new Error('Audio operation timed out'))
      },ms)
    })])
  } finally { clearTimeout(timeout) }
}
async function fetchBytes(url) {
  const abort=new AbortController()
  return withTimeout((async()=>{
    const response=await fetch(url,{signal:abort.signal})
    if (!response.ok) throw new Error('Audio request failed')
    return response.arrayBuffer()
  })(),waits.fetch,()=>abort.abort())
}

const createContext=()=>{
  const Audio=globalThis.AudioContext || globalThis.webkitAudioContext
  return Audio?new Audio():null
}

export function createAudioPlayer({createAudioContext=createContext,loadBytes=fetchBytes,onError=()=>{}}={}) {
  let context, resuming, active, settings
  const buffers=new Map(), reported=new Set()
  function report(key,message) {
    if (reported.has(key)) return
    reported.add(key)
    onError(message)
  }
  function stop() {
    if (!active) return
    const job=active
    active=null
    job.cancel?.()
  }
  function gainValue(track) { return (track.kind==='voice'?settings.voiceVolume:settings.effectsVolume)/100 }
  const available=track=>!track.option || settings[track.option]
  function configure(next) {
    const previous=settings
    settings=next
    if (!active) return
    const changed=key=>previous?.[key]!==next[key]
    if (!next.sound || (active.track && !available(active.track)) || (active.key==='result' && !next.scoreSound) ||
      (active.key in priorities && ['click','transition','finish'].includes(active.key) && !next[active.key]) ||
      (active.hasVoice && (changed('voiceEnabled') || changed('voice')))) {
      stop()
      return
    }
    if (active.gain) {
      const volume=gainValue(active.track)
      active.gain.gain.setTargetAtTime(volume,context.currentTime,.012)
    }
  }
  function unlock() {
    if (!settings?.sound) return Promise.resolve(false)
    if (resuming) return resuming
    try {
      if (!context) {
        context=createAudioContext()
        context?.addEventListener?.('statechange',()=>{
          if (context.state!=='running' && !resuming) stop()
        })
      }
    }
    catch { context=null }
    if (!context) {
      report('unsupported','تعذّر تهيئة الصوت في هذا المتصفح.')
      return Promise.resolve(false)
    }
    if (context.state==='running') {reported.delete('resume');return Promise.resolve(true)}
    try {
      // resume() must be called synchronously from the activation event.
      resuming=withTimeout(context.resume(),waits.resume).then(()=>{
        if (context.state!=='running') throw new Error('AudioContext is not running')
        reported.delete('resume')
        return true
      }).catch(()=>{
        report('resume','تعذّر بدء الصوت. اضغط داخل الصفحة ثم جرّب الصوت مجددًا.')
        return false
      }).finally(()=>{resuming=null})
      return resuming
    } catch {
      report('resume','تعذّر بدء الصوت. اضغط داخل الصفحة ثم جرّب الصوت مجددًا.')
      return Promise.resolve(false)
    }
  }
  function load(url) {
    if (!buffers.has(url)) {
      buffers.set(url,(async()=>{
        try {
          const bytes=await Promise.resolve().then(()=>loadBytes(url))
          const buffer=await withTimeout(context.decodeAudioData(bytes),waits.decode)
          reported.delete(url)
          return buffer
        } catch {
          buffers.delete(url)
          report(url,'تعذّر تحميل أحد مقاطع الصوت أو فك ترميزه. جرّب مرة أخرى.')
          return null
        }
      })())
    }
    return buffers.get(url)
  }
  async function preload(urls) {
    if (!context || !settings?.sound) return
    for (const url of new Set(urls.filter(Boolean))) {
      if (!settings.sound) break
      await load(url)
    }
  }
  function startTrack(job,track,buffer) {
    return new Promise(resolve=>{
      const source=context.createBufferSource()
      const gain=context.createGain()
      let ended=false
      function close() {
        if (ended) return
        ended=true
        source.onended=null
        source.disconnect()
        gain.disconnect()
        job.cancel=null
        job.gain=null
        resolve()
      }
      job.track=track
      job.gain=gain
      job.cancel=()=>{
        try {source.stop()} catch { /* The source may already have ended. */ }
        close()
      }
      gain.gain.value=gainValue(track)
      source.buffer=buffer
      source.connect(gain)
      gain.connect(context.destination)
      source.onended=close
      try { source.start() }
      catch (error) { close(); throw error }
    })
  }
  async function play(key,tracks) {
    if (!settings?.sound || !context) return
    if (key==='preview') {
      reported.delete('resume')
      for (const track of tracks) reported.delete(track.url)
    }
    if (!resuming && context.state!=='running') {
      report('resume','أوقف المتصفح الصوت مؤقتًا. اضغط داخل الصفحة لاستئنافه.')
      return
    }
    const clips=tracks.filter(track=>track.url || track.speak)
    if (!clips.length || (active && active.priority>priorities[key]) ||
      (active && ['click','transition','finish'].includes(key) && active.key===key)) return
    stop()
    const job={key,priority:priorities[key],hasVoice:clips.some(track=>track.kind==='voice')}
    active=job
    try {
      if (resuming && !await resuming) return
      for (const track of clips) {
        if (active!==job || !settings.sound || context.state!=='running') return
        if (!gainValue(track) || !available(track)) continue
        if (track.speak) {
          job.track=track
          const speech=track.speak(gainValue(track))
          job.cancel=speech.stop
          await speech.done
          job.cancel=null
          continue
        }
        const buffer=await load(track.url)
        if (active!==job || !settings.sound || context.state!=='running') return
        if (buffer && gainValue(track) && available(track)) await startTrack(job,track,buffer)
      }
    } catch {
      report('playback','تعذّر تشغيل المقطع الصوتي على هذا الجهاز.')
    } finally {
      if (active===job) active=null
    }
  }
  return {configure,unlock,preload,play,stop}
}
