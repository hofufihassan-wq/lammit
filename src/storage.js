const db = new Promise((resolve,reject) => {
  const request = indexedDB.open('ikhtabirni',1)
  request.onupgradeneeded = () => request.result.createObjectStore('data')
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
export async function load() {
  const conn = await db
  return new Promise((resolve,reject) => {
    const request = conn.transaction('data').objectStore('data').get('state')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function save(state, expectedRevision) {
  const payload = {...state, revision:expectedRevision+1}
  const conn = await db
  return new Promise((resolve,reject) => {
    const tx = conn.transaction('data','readwrite')
    const store = tx.objectStore('data')
    const request = store.get('state')
    let conflict = false
    request.onsuccess = () => {
      if ((request.result?.revision || 0) !== expectedRevision) {
        conflict = true
        tx.abort()
        return
      }
      store.put(payload,'state')
    }
    tx.oncomplete = () => resolve(payload.revision)
    tx.onabort = () => {
      if (!conflict) { reject(tx.error); return }
      const error = new Error('تغيّرت البيانات في تبويب آخر. صدّر نسخة من عملك عند الحاجة، ثم أعد تحميل الصفحة لمتابعة الحفظ.')
      error.code = 'STORAGE_CONFLICT'
      reject(error)
    }
    tx.onerror = () => reject(tx.error)
  })
}
export function download(name, value) {
  const blob = new Blob([typeof value === 'string' ? value : JSON.stringify(value,null,2)],{type:name.endsWith('.csv')?'text/csv;charset=utf-8':'application/json'})
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url),1000)
}
export async function imageFile(file) {
  if (!file) return Promise.resolve('')
  if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type) || file.size > 5 * 1024 * 1024) return Promise.reject(new Error('اختر صورة مدعومة بحجم لا يتجاوز ٥ ميغابايت.'))
  const original=await new Promise((resolve,reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
  if (!['image/jpeg','image/png'].includes(file.type) || typeof createImageBitmap!=='function') return original
  let image
  try {
    image=await createImageBitmap(file)
    const scale=Math.min(1,1440/Math.max(image.width,image.height))
    if (scale===1 && file.size<180000) return original
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(image.width*scale))
    canvas.height=Math.max(1,Math.round(image.height*scale))
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
    const compressed=canvas.toDataURL('image/webp',.84)
    return compressed.length<original.length && compressed.startsWith('data:image/') ? compressed : original
  } catch { return original }
  finally { image?.close() }
}
