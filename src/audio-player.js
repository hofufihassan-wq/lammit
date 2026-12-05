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

function decodeBuffer(context,bytes) {
  return new Promise((resolve,reject)=>{
    const decoding=context.decodeAudioData(bytes,resolve,reject)
    decoding?.then(resolve,reject)
  })
}

const silence='data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='
const createElement=()=>typeof Audio==='function' ? new Audio() : null

export function createAudioPlayer({createAudioContext=createContext,createMedia=createElement,loadBytes=fetchBytes,onError=()=>{}}={}) {
  let context, resuming, active, settings, media, priming
  let mediaReady=false, useMedia=false, activation=0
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
    if (active.media) setMediaVolume(active.track)
    if (active.gain) {
      const volume=gainValue(active.track)
      active.gain.gain.setTargetAtTime(volume,context.currentTime,.012)
    }
  }
  function primeMedia() {
    if (mediaReady) return Promise.resolve(true)
    if (priming) return priming
    try {
      media ||= createMedia()
      if (!media) return Promise.resolve(false)
      const token=activation
      media.muted=false
      media.src=silence
      priming=withTimeout(media.play(),waits.resume,()=>{
        if (token===activation) media.pause()
      }).then(()=>{
        if (token!==activation) return false
        mediaReady=true
        return true
      }).catch(()=>false).finally(()=>{
        if (token===activation) priming=null
      })
      return priming
    } catch { return Promise.resolve(false) }
  }
  function setMediaVolume(track) {
    const volume=gainValue(track)
    media.muted=volume===0
    media.volume=volume
  }
  function startMediaTrack(job,track) {
    return new Promise((resolve,reject)=>{
      let timer, ended=false
      function close(error) {
        if (ended) return
        ended=true
        if (error) mediaReady=false
        clearTimeout(timer)
        job.cancel=null
        job.media=false
        media.onended=null
        media.onerror=null
        media.pause()
        if (error) reject(error)
        else resolve()
      }
      job.track=track
      job.media=true
      job.cancel=()=>close()
      media.onended=()=>close()
      media.onerror=()=>close(new Error('Media playback failed'))
      media.src=track.url
      setMediaVolume(track)
      timer=setTimeout(()=>close(new Error('Media playback timed out')),30000)
      try {
        Promise.resolve(media.play()).catch(error=>{
          if (active===job) close(error)
        })
      } catch (error) { close(error) }
    })
  }
  function interrupt() {
    stop()
    activation++
    resuming=null
    priming=null
    mediaReady=false
    media?.pause()
  }
  function unlock() {
    if (!settings?.sound) return Promise.resolve(false)
    if (resuming) return resuming
    try {
      const session=globalThis.navigator?.audioSession
      if (session && session.type!=='playback') session.type='playback'
    } catch { /* Continue on browsers that restrict audio session selection. */ }
    if (!context) {
      try {
        context=createAudioContext()
        context?.addEventListener?.('statechange',()=>{
          if (context.state!=='running' && !resuming && !active?.media) stop()
        })
      } catch { context=null }
    }
    const fallback=primeMedia()
    if (context?.state==='running' && !useMedia) {
      reported.delete('resume')
      return Promise.resolve(true)
    }
    const token=activation
    async function useFallback() {
      const allowed=await fallback
      if (token!==activation) return false
      if (allowed) {
        useMedia=true
        reported.delete('resume')
        return true
      }
      report('resume','تعذّر بدء الصوت. اضغط داخل الصفحة ثم جرّب الصوت مجددًا.')
      return false
    }
    try {
      // Both paths start within the activation event.
      resuming=(context ? withTimeout(context.resume(),waits.resume).then(()=>{
        if (token!==activation) return false
        if (context.state!=='running') return useFallback()
        useMedia=false
        reported.delete('resume')
        return true
      }).catch(useFallback) : useFallback()).finally(()=>{if (token===activation) resuming=null})
      return resuming
    } catch {
      resuming=useFallback().finally(()=>{if (token===activation) resuming=null})
      return resuming
    }
  }
  function load(url) {
    if (!buffers.has(url)) {
      buffers.set(url,(async()=>{
        try {
          const bytes=await Promise.resolve().then(()=>loadBytes(url))
          const buffer=await withTimeout(decodeBuffer(context,bytes),waits.decode)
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
    if (!context || useMedia || !settings?.sound) return
    for (const url of new Set(urls.filter(Boolean))) {
      if (!settings.sound) break
      await load(url)
    }
  }
  function startTrack(job,track,buffer) {
    return new Promise((resolve,reject)=>{
      const source=context.createBufferSource()
      const gain=context.createGain()
      let ended=false
      function close(error) {
        if (ended) return
        ended=true
        source.onended=null
        source.disconnect()
        gain.disconnect()
        job.cancel=null
        job.gain=null
        if (error) reject(error)
        else resolve()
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
      source.onended=()=>close()
      try { source.start() }
      catch (error) { close(error) }
    })
  }
  async function play(key,tracks) {
    if (!settings?.sound || (!context && !resuming && !mediaReady)) return
    if (key==='preview') {
      reported.delete('playback')
      reported.delete('resume')
      for (const track of tracks) reported.delete(track.url)
    }
    if (!resuming && !mediaReady && context?.state!=='running') {
      report('resume','أوقف المتصفح الصوت مؤقتًا. اضغط داخل الصفحة لاستئنافه.')
      return
    }
    const clips=tracks.filter(track=>track.url)
    if (!clips.length || (active && active.priority>priorities[key]) ||
      (active && ['click','transition','finish'].includes(key) && active.key===key)) return
    stop()
    const job={key,priority:priorities[key],hasVoice:clips.some(track=>track.kind==='voice')}
    active=job
    try {
      if (resuming && !await resuming) return
      for (const track of clips) {
        if (active!==job || !settings.sound) return
        if (!gainValue(track) || !available(track)) continue
        if (mediaReady && (useMedia || context?.state!=='running')) {
          await startMediaTrack(job,track)
          continue
        }
        if (context?.state!=='running') return
        const buffer=await load(track.url)
        if (active!==job || !settings.sound) return
        if (!gainValue(track) || !available(track)) continue
        if (buffer && context.state==='running') {
          try { await startTrack(job,track,buffer) }
          catch (error) {
            if (!mediaReady || active!==job) throw error
            await startMediaTrack(job,track)
          }
        } else if (mediaReady) await startMediaTrack(job,track)
        else if (!buffer) useMedia=true

      }
    } catch {
      if (job.media || useMedia) mediaReady=false
      useMedia=true
      report('playback','تعذّر تشغيل المقطع الصوتي على هذا الجهاز.')
    } finally {
      if (active===job) active=null
    }
  }
  return {configure,unlock,preload,play,stop,interrupt}
}
