import { createApp } from 'vue'
import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/500.css'
import '@fontsource/tajawal/700.css'
import '@fontsource/tajawal/800.css'
import './style.css'
import App from './App.vue'

createApp(App).mount('#app')
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(console.error))
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let hasController=Boolean(navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if (hasController) window.dispatchEvent(new Event('lammit-update'))
    hasController=Boolean(navigator.serviceWorker.controller)
  })
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && navigator.onLine) {
      navigator.serviceWorker.getRegistration().then(registration=>registration?.update()).catch(()=>{})
    }
  })
}
