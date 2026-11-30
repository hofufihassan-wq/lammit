import assert from 'node:assert/strict'
import test from 'node:test'
import { CloudConflictError, CloudSyncError, createCloudClient, normalizeCloudConfig } from '../src/cloud-sync.js'

const config = {url:'https://quizproject.supabase.co',key:'sb_publishable_mock'}
const updatedAt = '2026-12-01T00:00:00Z'
const snapshot = {libraries:[{name:'الرياضيات'}],participants:[],results:[]}
const session = {
  access_token:'mock-access',
  refresh_token:'mock-refresh',
  expires_at:1780000000,
  user:{id:'mock-user',email:'student@example.test'}
}
const json = (value,status = 200) => new Response(JSON.stringify(value),{status})
const saved = version => [{version,snapshot,updated_at:updatedAt}]

function mockClient(respond) {
  return createCloudClient({...config,fetcher:async (url,options) => {
    assert.equal(options.headers.apikey,config.key)
    assert.equal(options.credentials,'omit')
    assert.equal(options.cache,'no-store')
    assert.equal(options.redirect,'error')
    assert.equal(new URL(url).origin,config.url)
    if (options.body !== undefined) assert.equal(options.headers['Content-Type'],'application/json')
    return respond(new URL(url),options,options.body ? JSON.parse(options.body) : undefined)
  }})
}

test('validates canonical HTTPS project URLs and accepts public keys only', () => {
  assert.deepEqual(normalizeCloudConfig({url:' HTTPS://QUIZPROJECT.SUPABASE.CO/ ',key:' sb_publishable_mock '}),config)
  const token = role => 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify({role})).toString('base64url') + '.mock'
  assert.equal(normalizeCloudConfig({...config,key:token('anon')}).key,token('anon'))
  for (const key of ['sb_secret_private',token('service_role'),token('authenticated'),'missing']) {
    assert.throws(() => normalizeCloudConfig({...config,key}),CloudSyncError)
  }
  for (const url of ['http://quizproject.supabase.co','https://quizproject.supabase.co/path',
    'https://quizproject.supabase.co@other.test','https://supabase.co.other.test','https://quizproject.supabase.co:9999']) {
    assert.throws(() => normalizeCloudConfig({...config,url}),CloudSyncError)
  }
})

test('sign-in and refresh send passwords and refresh tokens only to auth endpoints', async () => {
  const client = mockClient((url,options,body) => {
    assert.equal(url.pathname,'/auth/v1/token')
    assert.equal(options.method,'POST')
    assert.equal(options.headers.Authorization,undefined)
    if (url.searchParams.get('grant_type') === 'password') {
      assert.deepEqual(body,{email:'student@example.test',password:'mock-password'})
      return json(session)
    }
    assert.equal(url.searchParams.get('grant_type'),'refresh_token')
    assert.deepEqual(body,{refresh_token:'mock-refresh'})
    return json({...session,refresh_token:'rotated'})
  })
  const loggedIn = await client.signIn('student@example.test','mock-password')
  assert.deepEqual(loggedIn,{
    accessToken:'mock-access',refreshToken:'mock-refresh',expiresAt:1780000000000,
    user:{id:'mock-user',email:'student@example.test'}
  })
  assert.equal((await client.refresh(loggedIn.refreshToken)).refreshToken,'rotated')
})

test('sign-up uses a code challenge and local logout preserves other sessions', async () => {
  const redirectTo = 'https://school.github.io/quiz/'
  const client = mockClient((url,options,body) => {
    assert.equal(options.method,'POST')
    if (url.pathname === '/auth/v1/signup') {
      assert.equal(url.searchParams.get('redirect_to'),redirectTo)
      assert.equal(body.email,'student@example.test')
      assert.equal(body.password,'mock-password')
      assert.equal(body.code_challenge_method,'s256')
      assert.match(body.code_challenge,/^[A-Za-z0-9_-]{43}$/)
      return json({id:'mock-unconfirmed'})
    }
    assert.equal(url.pathname,'/auth/v1/logout')
    assert.equal(url.searchParams.get('scope'),'local')
    assert.equal(options.headers.Authorization,'Bearer mock-access')
    return new Response(null,{status:204})
  })
  assert.equal(await client.signUp('student@example.test','mock-password',redirectTo),null)
  await client.signOut('mock-access')
})

test('pull reads only the authenticated snapshot selected by RLS', async () => {
  let data = []
  const client = mockClient((url,options,body) => {
    assert.equal(url.pathname,'/rest/v1/ikhtabirni_snapshots')
    assert.equal(url.searchParams.get('select'),'version,snapshot,updated_at')
    assert.equal(url.searchParams.has('user_id'),false)
    assert.equal(options.method,'GET')
    assert.equal(options.headers.Authorization,'Bearer mock-access')
    assert.equal(body,undefined)
    return json(data)
  })
  assert.equal(await client.pull('mock-access'),null)
  data = saved(4)
  assert.deepEqual(await client.pull('mock-access'),{version:4,snapshot,updatedAt})
  await assert.rejects(client.pull(),{status:401})
})

test('push uses atomic compare-and-swap and surfaces a version conflict', async () => {
  let version = 0
  const client = mockClient((url,options,body) => {
    assert.equal(url.pathname,'/rest/v1/rpc/ikhtabirni_write_snapshot')
    assert.equal(options.method,'POST')
    assert.equal(options.headers.Authorization,'Bearer mock-access')
    assert.deepEqual(body.new_snapshot,snapshot)
    assert.equal('user_id' in body,false)
    if (body.expected_version !== version) return json({code:'PT409',message:'SENSITIVE DETAIL'},409)
    return json(saved(++version))
  })
  assert.equal((await client.push('mock-access',snapshot,0)).version,1)
  assert.equal((await client.push('mock-access',snapshot,1)).version,2)
  await assert.rejects(client.push('mock-access',snapshot,1),CloudConflictError)
  await assert.rejects(client.push('mock-access',snapshot,0),CloudConflictError)
  await assert.rejects(client.push('mock-access',snapshot,-1),{status:400})
  await assert.rejects(client.push('mock-access',[],2),{status:400})
})

test('provider details and network exceptions stay out of messages', async () => {
  const client = mockClient(() => json({error_code:'invalid_credentials',message:'private'},400))
  await assert.rejects(client.signIn('student@example.test','mock-password'),error =>
    error.status === 400 && !error.message.includes('private'))
  const offline = mockClient(() => { throw new Error('private') })
  await assert.rejects(offline.pull('mock-access'),error => error.status === 0 && !error.message.includes('private'))
  const incomplete = mockClient(() => json(null))
  await assert.rejects(incomplete.pull('mock-access'),{status:502})
})
