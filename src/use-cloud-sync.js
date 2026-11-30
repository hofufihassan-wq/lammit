import { onUnmounted, ref } from 'vue'
import { CloudConflictError, createCloudClient, normalizeCloudConfig } from './cloud-sync.js'

const key='ikhtabirni-cloud-v1'
function defaultConnector() {
  const {VITE_SUPABASE_URL:url,VITE_SUPABASE_KEY:key}=import.meta.env
  if (!url || !key) return null
  try { return normalizeCloudConfig({url,key}) }
  catch { return null }
}
function readSaved() {
  try { return JSON.parse(localStorage.getItem(key)) || {} }
  catch { return {} }
}
async function digest(value) {
  const ordered=item=>{
    if (Array.isArray(item)) return item.map(ordered)
    if (!item || typeof item!=='object') return item
    return Object.fromEntries(Object.keys(item).sort().map(k=>[k,ordered(item[k])]))
  }
  const bytes=new TextEncoder().encode(JSON.stringify(ordered(value)))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
}
export function useCloudSync({getSnapshot, pristine, applySnapshot, flush}) {
  const saved=readSaved()
  const connector=ref(saved.connector || defaultConnector()), session=ref(saved.session || null)
  const status=ref(session.value?'signedin':'signedout'), message=ref(''), busy=ref(false), conflict=ref(null)
  let base=saved.base || null, lastAccount=saved.lastAccount || ''
  let timer, poll, applying=false
  const account=()=>connector.value.url+':'+session.value.user.id
  function saveAccount() {
    try {localStorage.setItem(key,JSON.stringify({connector:connector.value,session:session.value,base,lastAccount}))}
    catch { /* The active session will remain usable in this tab. */ }
  }
  function present(state,text='') {status.value=state;message.value=text}
  function failed(error) {
    if (error.status===0 || !navigator.onLine) present('offline','تعذّر الوصول إلى خادم المزامنة. احتفظنا ببياناتك على هذا الجهاز.')
    else present('error',error.message || 'تعذّرت المزامنة.')
  }
  async function token(client) {
    if (session.value.expiresAt<Date.now()+60_000) {
      try { session.value=await client.refresh(session.value.refreshToken) }
      catch (error) {
        if ([400,401,403].includes(error.status)) {
          session.value=null
          saveAccount()
          throw new Error('انتهت جلسة المزامنة. سجّل الدخول مجددًا.')
        }
        throw error
      }
      saveAccount()
    }
    return session.value.accessToken
  }
  function accept(version,hash) {
    base={account:account(),version,hash}
    lastAccount=base.account
    conflict.value=null
    saveAccount()
    present('synced','تم تحديث النسخة المشتركة.')
  }
  function disagree(remote,hash) {
    conflict.value={version:remote?.version || 0,localHash:hash}
    present('signedin','اختر النسخة التي تريد الاحتفاظ بها.')
  }
  async function install(remote) {
    applying=true
    try { await applySnapshot(remote.snapshot) }
    finally { applying=false }
  }
  async function sync(resolution) {
    if (!session.value || busy.value || (conflict.value && !resolution)) return
    busy.value=true
    present('syncing')
    try {
      await flush()
      const client=createCloudClient(connector.value)
      const access=await token(client)
      const remote=await client.pull(access)
      const local=getSnapshot()
      const localHash=await digest(local)
      const remoteHash=remote ? await digest(remote.snapshot) : ''
      const version=remote?.version || 0
      const current=account()
      const previous=base?.account===current?base:null
      const sameAccount=!lastAccount || lastAccount===current
      if (resolution && (conflict.value?.version!==version || conflict.value?.localHash!==localHash)) {
        disagree(remote,localHash)
        return
      }
      if (JSON.stringify(local)!==JSON.stringify(getSnapshot())) {
        schedule()
        return
      }
      if (remote && remoteHash===localHash) {
        accept(version,localHash)
      } else if ((resolution==='remote' && remote) || (remote && sameAccount && (previous?.hash===localHash || (!previous && pristine())))) {
        await install(remote)
        accept(version,remoteHash)
      } else if (resolution==='local' || (!resolution && sameAccount && ((!remote && !previous) || previous?.version===version))) {
        const written=await client.push(access,local,version)
        accept(written.version,localHash)
      } else {
        disagree(remote,localHash)
      }
    } catch (error) {
      if (error instanceof CloudConflictError) {
        conflict.value=null
        clearTimeout(timer)
        timer=setTimeout(()=>void sync(),500)
        present('signedin','تغيّرت النسخة المشتركة. جارٍ التحقق من أحدث نسخة.')
      } else failed(error)
    } finally { busy.value=false }
  }
  async function auth({mode,url,key,email,password}) {
    if (busy.value || session.value) return
    busy.value=true
    present('connecting')
    try {
      const config=normalizeCloudConfig({url,key})
      const client=createCloudClient(config)
      const loggedIn=mode==='signup'
        ? await client.signUp(email,password,new URL('.',location.href).href)
        : await client.signIn(email,password)
      connector.value=config
      session.value=loggedIn
      saveAccount()
      if (!loggedIn) present('signedout','تحقّق من بريدك لتأكيد الحساب، ثم سجّل الدخول.')
    } catch (error) { failed(error) }
    finally { busy.value=false }
    if (session.value) await sync()
  }
  async function signout() {
    if (!session.value || busy.value) return
    busy.value=true
    try { await createCloudClient(connector.value).signOut(session.value.accessToken) }
    catch { /* End the local session even if the network is unavailable. */ }
    finally {
      session.value=null
      conflict.value=null
      saveAccount()
      present('signedout','تم تسجيل الخروج. بيانات هذا الجهاز محفوظة.')
      busy.value=false
    }
  }
  function schedule() {
    if (!session.value || applying || conflict.value) return
    clearTimeout(timer)
    timer=setTimeout(()=>{
      if (busy.value) schedule()
      else void sync()
    },850)
  }
  function start() {
    window.addEventListener('online',schedule)
    poll=setInterval(()=>{if (document.visibilityState==='visible') void sync()},30_000)
    if (session.value) void sync()
  }
  onUnmounted(()=>{
    clearTimeout(timer)
    clearInterval(poll)
    window.removeEventListener('online',schedule)
  })
  return {connector,session,status,message,busy,conflict,auth,signout,sync,schedule,start}
}
