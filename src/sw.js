const cacheName = '__CACHE__'
const files = __FILES__

self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName)
    try {
      await cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))
      const index=await cache.match('./index.html')
      const html=index && await index.text()
      // The hosting CDN can briefly return an index from a different release.
      const entry=files.find(path=>/^\.\/assets\/index-[^/]+\.js$/u.test(path))
      if (!html || !entry || !html.includes(entry)) throw new Error('Inconsistent release assets')
    } catch (error) {
      await caches.delete(cacheName)
      throw error
    }
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const old=(await caches.keys()).filter(key=>key.startsWith('ikhtabirni-') && key!==cacheName)
    await Promise.all(old.slice(0,-1).map(key=>caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return
  event.respondWith(caches.open(cacheName).then(async cache => {
    if (event.request.mode === 'navigate') return (await cache.match('./index.html')) || fetch(event.request)
    let cached=await cache.match(event.request,{ignoreVary:true})
    const pathname=new URL(event.request.url).pathname
    if (!cached && pathname.startsWith(new URL('./assets/',self.registration.scope).pathname)) {
      cached=await caches.match(event.request,{ignoreVary:true})
    }
    if (!cached) return fetch(event.request)
    const range=event.request.headers.get('Range')
    return range && new URL(event.request.url).pathname.endsWith('.mp3') ? audioRange(cached,range) : cached
  }))
})

async function audioRange(response,header) {
  const range=/^bytes=(\d*)-(\d*)$/u.exec(header)
  if (!range || (!range[1] && !range[2])) return response
  const data=await response.arrayBuffer()
  const size=data.byteLength
  const start=range[1] ? Number(range[1]) : Math.max(0,size-Number(range[2]))
  const end=range[1] && range[2] ? Math.min(Number(range[2]),size-1) : size-1
  if (start>end || start>=size) return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}})
  return new Response(data.slice(start,end+1),{status:206,headers:{
    'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
    'Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${size}`
  }})
}
