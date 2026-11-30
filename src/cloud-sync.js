export class CloudSyncError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'CloudSyncError'
    this.status = status
  }
}

export class CloudConflictError extends CloudSyncError {
  constructor() {
    super(409, 'تغيّرت النسخة السحابية على جهاز آخر.')
    this.name = 'CloudConflictError'
  }
}

function isPublicKey(key) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)) return false
  try {
    const payload = key.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')
    return JSON.parse(atob(payload)).role === 'anon'
  } catch {
    return false
  }
}

export function normalizeCloudConfig({url = '',key = ''} = {}) {
  const origin = String(url).trim().replace(/\/$/, '')
  const publicKey = String(key).trim()
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/i.test(origin)) {
    throw new CloudSyncError(400, 'أدخل رابط مشروع Supabase بصيغة HTTPS مثل https://project.supabase.co.')
  }
  if (!isPublicKey(publicKey)) {
    throw new CloudSyncError(400, 'أدخل مفتاح Supabase العام Publishable أو anon.')
  }
  return {url:origin.toLowerCase(),key:publicKey}
}

function responseError(status, code) {
  if (code === 'email_not_confirmed') return new CloudSyncError(status, 'أكّد بريدك من رسالة Supabase ثم سجّل الدخول.')
  if (code === 'invalid_credentials') return new CloudSyncError(status, 'تحقّق من البريد الإلكتروني وكلمة المرور.')
  if (code === 'weak_password') return new CloudSyncError(status, 'اختر كلمة مرور أقوى.')
  if (code === 'signup_disabled') return new CloudSyncError(status, 'التسجيل غير مفعّل في مشروع Supabase.')
  if (code === 'PGRST202' || code === 'PGRST205' || code === '42P01') {
    return new CloudSyncError(status, 'طبّق ملف إعداد قاعدة البيانات في مشروع Supabase ثم حاول مرة أخرى.')
  }
  if (status === 401) return new CloudSyncError(status, 'انتهت جلسة المزامنة أو تعذّر تسجيل الدخول.')
  if (status === 403) return new CloudSyncError(status, 'المشروع أو الحساب لا يملك الإذن المطلوب للمزامنة.')
  if (status === 413) return new CloudSyncError(status, 'النسخة أكبر من الحد المسموح للرفع في مشروع Supabase.')
  if (status === 429) return new CloudSyncError(status, 'انتظر قليلًا ثم حاول المزامنة مرة أخرى.')
  return new CloudSyncError(status, 'تعذّر إكمال العملية مع Supabase.')
}

function readSession(data) {
  const expiresAt = Number.isFinite(data?.expires_at)
    ? data.expires_at * 1000
    : Date.now() + Number(data?.expires_in) * 1000
  if (typeof data?.access_token !== 'string' || !data.access_token ||
      typeof data.refresh_token !== 'string' || !data.refresh_token ||
      typeof data.user?.id !== 'string' || !Number.isFinite(expiresAt)) {
    throw new CloudSyncError(502, 'استجابة تسجيل الدخول غير مكتملة.')
  }
  return {
    accessToken:data.access_token,refreshToken:data.refresh_token,expiresAt,
    user:{id:data.user.id,email:data.user.email ?? ''}
  }
}

function readSnapshot(data) {
  if (!Array.isArray(data) || data.length > 1) {
    throw new CloudSyncError(502, 'استجابة النسخة السحابية غير صالحة.')
  }
  if (!data.length) return null
  const row = data[0]
  if (!Number.isSafeInteger(row?.version) || row.version < 1 ||
      !row.snapshot || typeof row.snapshot !== 'object' || Array.isArray(row.snapshot) ||
      typeof row.updated_at !== 'string') {
    throw new CloudSyncError(502, 'استجابة النسخة السحابية غير صالحة.')
  }
  return {version:row.version,snapshot:row.snapshot,updatedAt:row.updated_at}
}

async function signupChallenge() {
  const verifier = crypto.getRandomValues(new Uint8Array(32))
  const encoded = btoa(String.fromCharCode(...verifier)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(encoded)))
  return btoa(String.fromCharCode(...digest)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}

export function createCloudClient({url,key,fetcher = globalThis.fetch} = {}) {
  const config = normalizeCloudConfig({url,key})

  async function request(path,{method = 'GET',token,body} = {}) {
    const headers = {apikey:config.key,Accept:'application/json'}
    if (token !== undefined) {
      if (typeof token !== 'string' || !token) throw new CloudSyncError(401, 'سجّل الدخول لمزامنة بياناتك.')
      headers.Authorization = 'Bearer ' + token
    }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    let response
    try {
      response = await fetcher(config.url + path,{
        method,headers,body:body === undefined ? undefined : JSON.stringify(body),
        credentials:'omit',cache:'no-store',redirect:'error'
      })
    } catch {
      throw new CloudSyncError(0, 'تعذّر الاتصال بمشروع Supabase. تحقّق من اتصال الإنترنت وحاول مرة أخرى.')
    }
    if (response.status === 204) return null
    const data = await response.json().catch(() => null)
    if (!response.ok) throw responseError(response.status,data?.error_code ?? data?.code)
    return data
  }

  return {
    async signIn(email,password) {
      const data = await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}})
      return readSession(data)
    },
    async signUp(email,password,redirectTo) {
      const query = redirectTo ? '?' + new URLSearchParams({redirect_to:redirectTo}) : ''
      // Password sign-in follows confirmation. The verification link carries a one-time code.
      const code_challenge = await signupChallenge()
      const body = {email,password,code_challenge,code_challenge_method:'s256'}
      const data = await request('/auth/v1/signup' + query,{method:'POST',body})
      if (data?.access_token) return readSession(data)
      if (typeof (data?.user?.id ?? data?.id) === 'string') return null
      throw new CloudSyncError(502, 'استجابة إنشاء الحساب غير مكتملة.')
    },
    async refresh(refreshToken) {
      const data = await request('/auth/v1/token?grant_type=refresh_token',{
        method:'POST',body:{refresh_token:refreshToken}
      })
      return readSession(data)
    },
    async signOut(accessToken) {
      await request('/auth/v1/logout?scope=local',{method:'POST',token:accessToken})
    },
    async pull(accessToken) {
      const data = await request('/rest/v1/ikhtabirni_snapshots?select=version,snapshot,updated_at',{
        token:accessToken ?? ''
      })
      return readSnapshot(data)
    },
    async push(accessToken,snapshot,expectedVersion) {
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) {
        throw new CloudSyncError(400, 'إصدار النسخة المطلوب تحديثها غير صالح.')
      }
      if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
        throw new CloudSyncError(400, 'بيانات النسخة المطلوب رفعها غير صالحة.')
      }
      try {
        const saved = readSnapshot(await request('/rest/v1/rpc/ikhtabirni_write_snapshot',{
          method:'POST',token:accessToken ?? '',body:{expected_version:expectedVersion,new_snapshot:snapshot}
        }))
        if (saved?.version !== expectedVersion+1) {
          throw new CloudSyncError(502, 'تعذّر تأكيد حفظ النسخة السحابية.')
        }
        return saved
      } catch (error) {
        if (error instanceof CloudSyncError && error.status === 409) throw new CloudConflictError()
        throw error
      }
    }
  }
}
