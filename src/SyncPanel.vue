<script setup>
import { computed, ref, watch } from 'vue'
import { Cloud, CloudCheck, CloudOff, GitCompareArrows, Link2, LogOut, RefreshCw } from '@lucide/vue'

const props = defineProps({
  connector:{type:Object,default:null},
  session:{type:Object,default:null},
  status:{type:String,default:''},
  message:{type:String,default:''},
  busy:{type:Boolean,default:false},
  conflict:{type:[Boolean,Object],default:false}
})
const emit = defineEmits(['auth','signout','sync','resolve'])

const mode = ref('signin')
const url = ref('')
const key = ref('')
const email = ref('')
const password = ref('')
const resolution = ref('')
const connectorDetails = ref(null)
const emptyRemote = computed(() => props.conflict?.version === 0)
const statusLabels = {
  idle:'جاهزة للربط',
  connecting:'جارٍ الاتصال',
  signedout:'الحساب غير متصل',
  signedin:'الحساب متصل',
  syncing:'جارٍ التزامن',
  synced:'تم التزامن',
  offline:'بانتظار اتصال الإنترنت',
  error:'تعذّر الاتصال أو التزامن',
  conflict:'يلزم اختيار نسخة'
}
const label = computed(() => {
  if (props.conflict) return statusLabels.conflict
  if (Object.hasOwn(statusLabels,props.status)) return statusLabels[props.status]
  return props.session ? statusLabels.signedin : statusLabels.signedout
})
const statusIcon = computed(() => {
  if (props.status==='error' || props.status==='offline') return CloudOff
  if (props.conflict) return GitCompareArrows
  return props.session && props.status!=='syncing' ? CloudCheck : Cloud
})

watch([() => props.connector?.url, () => props.connector?.key], ([savedUrl,savedKey]) => {
  url.value = savedUrl || ''
  key.value = savedKey || ''
},{immediate:true})
watch([() => props.conflict,emptyRemote], () => { resolution.value='' })

function showConnector() { connectorDetails.value.open = true }
function authenticate() {
  emit('auth',{mode:mode.value,url:url.value.trim(),key:key.value.trim(),email:email.value.trim(),password:password.value})
  password.value=''
}
</script>

<template>
  <div class="sync-panel stack">
    <div class="sync-overview row between wrap">
      <div class="sync-intro row">
        <span class="sync-icon"><Cloud :size="23" aria-hidden="true"/></span>
        <p>زامن المكتبات ونتائج الاختبارات والإعدادات بين أجهزتك باستخدام الحساب نفسه.</p>
      </div>
      <span class="sync-status row" :class="status" role="status">
        <component :is="statusIcon" :size="17" aria-hidden="true"/>{{label}}
      </span>
    </div>
    <p v-if="message" class="sync-message" :class="{error:status==='error'}" role="status">{{message}}</p>

    <div v-if="session" class="sync-account stack">
      <div class="sync-account-header row between wrap">
        <div class="stack compact">
          <strong>الحساب المتصل</strong>
          <bdi v-if="session.user?.email" class="sync-email">{{session.user.email}}</bdi>
        </div>
        <div class="row wrap">
          <button type="button" class="primary" :disabled="busy || Boolean(conflict)" @click="emit('sync')">
            <RefreshCw :size="17" aria-hidden="true"/> زامن الآن
          </button>
          <button type="button" :disabled="busy" @click="emit('signout')">
            <LogOut :size="17" aria-hidden="true"/> تسجيل الخروج
          </button>
        </div>
      </div>

      <section v-if="conflict" class="sync-conflict stack" aria-label="اختيار نسخة البيانات">
        <h3 class="row"><GitCompareArrows :size="19" aria-hidden="true"/> اختيار نسخة البيانات</h3>
        <p>{{emptyRemote ? 'حسابك السحابي فارغ حاليًا. يمكنك رفع بيانات هذا الجهاز إلى حسابك.' : 'توجد بيانات مختلفة على هذا الجهاز وفي حسابك. اختر النسخة التي تريد استخدامها.'}}</p>
        <div v-if="!resolution" class="row wrap">
          <button type="button" :disabled="busy" @click="resolution='local'">{{emptyRemote ? 'رفع نسخة الجهاز' : 'الاحتفاظ بنسخة الجهاز'}}</button>
          <button v-if="!emptyRemote" type="button" :disabled="busy" @click="resolution='remote'">الاحتفاظ بالنسخة السحابية</button>
        </div>
        <div v-else class="stack compact">
          <p>{{emptyRemote ? 'ستُحفظ بيانات هذا الجهاز في الحساب المتصل.' : resolution==='local'
            ? 'ستحلّ بيانات هذا الجهاز محل بيانات حسابك السحابية.'
            : 'ستحلّ بيانات حسابك السحابية محل البيانات المحفوظة على هذا الجهاز.'}}</p>
          <div class="row wrap">
            <button class="primary" type="button" :disabled="busy" @click="emit('resolve',resolution)">{{emptyRemote ? 'تأكيد رفع البيانات' : 'تأكيد استبدال البيانات'}}</button>
            <button type="button" :disabled="busy" @click="resolution=''">رجوع</button>
          </div>
        </div>
      </section>
    </div>

    <form v-else class="stack sync-auth" @submit.prevent="authenticate">
      <fieldset class="sync-form">
        <legend>ربط حساب التزامن</legend>
        <div class="sync-modes row wrap" role="group" aria-label="طريقة الاتصال">
          <button type="button" :aria-pressed="mode==='signin'" :class="{selected:mode==='signin'}" :disabled="busy" @click="mode='signin'">تسجيل الدخول</button>
          <button type="button" :aria-pressed="mode==='signup'" :class="{selected:mode==='signup'}" :disabled="busy" @click="mode='signup'">حساب جديد</button>
        </div>
        <details ref="connectorDetails" :open="!connector?.url" class="sync-connector">
          <summary><Link2 :size="17" aria-hidden="true"/> إعدادات مشروع Supabase</summary>
          <div class="stack compact sync-connector-fields">
            <p class="muted">استخدم عنوان مشروعك ومفتاح النشر العام أو مفتاح <bdi>anon</bdi>.</p>
            <label>
              عنوان المشروع
              <input v-model="url" type="url" dir="ltr" inputmode="url" placeholder="https://project.supabase.co" autocomplete="off" spellcheck="false" autocapitalize="none" required :disabled="busy" @invalid="showConnector">
            </label>
            <label>
              المفتاح العام
              <input v-model="key" type="text" dir="ltr" placeholder="sb_publishable_..." autocomplete="off" spellcheck="false" autocapitalize="none" required :disabled="busy" @invalid="showConnector">
            </label>
          </div>
        </details>
        <div class="sync-fields">
          <label>
            البريد الإلكتروني
            <input v-model="email" type="email" dir="ltr" autocomplete="username" required :disabled="busy">
          </label>
          <label>
            كلمة المرور
            <input v-model="password" type="password" dir="ltr" :autocomplete="mode==='signup'?'new-password':'current-password'" :minlength="mode==='signup'?6:undefined" required :disabled="busy">
          </label>
        </div>
        <button type="submit" class="primary align-start" :disabled="busy">
          {{mode==='signup'?'إنشاء الحساب':'دخول ومزامنة'}}
        </button>
      </fieldset>
    </form>
  </div>
</template>

<style scoped>
.sync-panel {gap:.85rem}
.sync-overview {gap:.7rem 1rem}
.sync-intro {flex:1 1 15rem;min-width:0}
.sync-icon {display:grid;place-items:center;flex:none;width:43px;height:43px;border-radius:12px;background:color-mix(in srgb,var(--accent) 14%,var(--card));color:var(--accent-text)}
.sync-status {flex:none;gap:.35rem;padding:.4rem .65rem;border:1px solid var(--border);border-radius:999px;color:var(--muted);background:var(--field);font-weight:700;font-size:.88rem}
.sync-status.synced {color:var(--good)}
.sync-status.error {color:var(--bad)}
.sync-status.offline {color:var(--warn)}
.sync-message {padding:.6rem .75rem;border-radius:10px;background:var(--field)}
.sync-account,.sync-form {padding:.85rem;margin:0;border:1px solid var(--border);border-radius:13px;background:color-mix(in srgb,var(--field) 45%,var(--card))}
.sync-form {display:grid;gap:.75rem}
.sync-form legend {font-weight:800}
.sync-account-header {gap:.65rem}
.sync-email {overflow-wrap:anywhere;color:var(--muted);text-align:start}
.sync-fields {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}
.sync-modes button {min-height:36px;padding:.45rem .75rem}
.sync-connector {border:1px solid var(--border);border-radius:11px;padding:.62rem .7rem}
.sync-connector summary {font-weight:700;cursor:pointer;color:var(--accent-text)}
.sync-connector summary svg {vertical-align:middle;margin-inline:.15rem .25rem}
.sync-connector-fields {gap:.55rem;margin-top:.6rem}
.sync-conflict {gap:.55rem;border-radius:10px;border:1px solid color-mix(in srgb,var(--warn) 50%,var(--border));background:color-mix(in srgb,var(--warn) 8%,var(--card));padding:.75rem}
.sync-conflict h3 svg {color:var(--warn);flex:none}
@media (max-width:520px) {
  .sync-fields {grid-template-columns:minmax(0,1fr)}
  .sync-account,.sync-form {padding:.65rem}
}
</style>
