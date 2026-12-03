const cacheName = '__CACHE__'
const files = __FILES__

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()))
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
    const cached=await cache.match(event.request,{ignoreVary:true})
    const pathname=new URL(event.request.url).pathname
    if (!cached) {
      if (pathname.startsWith(new URL('./assets/',self.registration.scope).pathname)) {
        const prior=await caches.match(event.request,{ignoreVary:true})
        if (prior) return prior
      }
      return fetch(event.request)
    }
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
