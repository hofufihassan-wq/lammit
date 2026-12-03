import { createApp } from 'vue'
import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/500.css'
import '@fontsource/tajawal/700.css'
import '@fontsource/tajawal/800.css'
import './style.css'
import App from './App.vue'

createApp(App).mount('#app')
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workers=navigator.serviceWorker
  let controller=workers.controller
  workers.addEventListener('controllerchange',()=>{
    const next=workers.controller
    if (controller && next && next!==controller) window.dispatchEvent(new Event('lammit-update'))
    controller=next
  })
  let registered
  window.addEventListener('load',()=>{
    registered=workers.register('./sw.js',{updateViaCache:'none'}).catch(console.error)
  })
  async function checkUpdate() {
    if (document.hidden || !navigator.onLine) return
    try {
      const registration=await (registered || workers.getRegistration())
      await registration?.update()
    } catch { /* Offline clients keep the last complete release. */ }
  }
  document.addEventListener('visibilitychange',checkUpdate)
  window.addEventListener('online',checkUpdate)
}
