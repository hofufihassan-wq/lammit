import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { feedback } from '../src/audio-policy.js'

const api = 'https://texttospeech.googleapis.com'
const names = { male:'ar-XA-Chirp3-HD-Charon', female:'ar-XA-Chirp3-HD-Aoede' }
const audio = new URL('../src/assets/audio/', import.meta.url)
const output = new URL('voices/',audio)
const usage = 'Usage: node --use-env-proxy tools/generate-google-voices.mjs --project YOUR_GOOGLE_CLOUD_PROJECT_ID'

async function generate(project) {
  if (existsSync(output)) throw new Error('The voice asset directory already exists: src/assets/audio/voices/.')

  let token
  try {
    token = execFileSync('gcloud',['auth','application-default','print-access-token'],{
      encoding:'utf8', stdio:['ignore','pipe','pipe'], timeout:30_000, maxBuffer:65_536
    }).trim()
  } catch {
    throw new Error('Google Application Default Credentials are unavailable. Check the Google Cloud CLI and the configured identity.')
  }
  if (!token) throw new Error('Google Application Default Credentials returned an empty token.')

  const headers = { Authorization:`Bearer ${token}`, 'x-goog-user-project':project }
  async function request(path, body) {
    let response
    try {
      response = await fetch(new URL(path,api), {
        method:body ? 'POST' : 'GET',
        headers:body ? {...headers,'Content-Type':'application/json'} : headers,
        body:body ? JSON.stringify(body) : undefined,
        redirect:'error',
        signal:AbortSignal.timeout(30_000)
      })
    } catch {
      throw new Error('The Google Cloud Text-to-Speech endpoint was unreachable.')
    }
    const payload = await response.json().catch(()=>null)
    if (!response.ok) {
      const status = payload?.error?.status
      const detail = typeof status==='string' && /^[A-Z_]+$/.test(status) ? ` (${status})` : ''
      throw new Error(`Google Cloud Text-to-Speech returned HTTP ${response.status}${detail}.`)
    }
    if (!payload || typeof payload!=='object') throw new Error('Google Cloud Text-to-Speech returned an invalid response.')
    return payload
  }

  const available = await request('/v1/voices?languageCode=ar-XA')
  for (const [gender,name] of Object.entries(names)) {
    const voice = available.voices?.find(item=>item.name===name)
    if (!voice || voice.ssmlGender!==gender.toUpperCase() || !voice.languageCodes?.includes('ar-XA')) {
      throw new Error(`The requested Arabic Chirp 3 HD voice is unavailable: ${name}`)
    }
  }

  const generated = []
  for (const [gender,name] of Object.entries(names)) {
    for (const [tier,{phrase:text}] of Object.entries(feedback)) {
      const payload = await request('/v1/text:synthesize',{
        input:{text},
        voice:{languageCode:'ar-XA',name},
        audioConfig:{audioEncoding:'MP3'}
      })
      const bytes = typeof payload.audioContent==='string' ? Buffer.from(payload.audioContent,'base64') : Buffer.alloc(0)
      const mp3 = bytes.length>3 && (bytes.toString('ascii',0,3)==='ID3' || bytes[0]===0xff && (bytes[1]&0xe0)===0xe0)
      if (!mp3) throw new Error(`Google returned invalid MP3 audio for ${gender}/${tier}.`)
      generated.push({gender,tier,bytes})
    }
  }

  await mkdir(audio,{recursive:true})
  const stage = await mkdtemp(fileURLToPath(new URL('.google-voices-',audio)))
  try {
    for (const gender of Object.keys(names)) await mkdir(`${stage}/${gender}`)
    for (const {gender,tier,bytes} of generated) await writeFile(`${stage}/${gender}/${tier}.mp3`,bytes)
    await rename(stage,output)
  } finally {
    await rm(stage,{recursive:true,force:true})
  }
  console.log(`Saved ${generated.length} Google Chirp 3 HD clips under src/assets/audio/voices/.`)
}

const args = process.argv.slice(2)
if (args.length===1 && args[0]==='--help') {
  console.log(usage)
} else if (args.length!==2 || args[0]!=='--project' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(args[1])) {
  console.error(usage)
  process.exitCode=2
} else {
  try { await generate(args[1]) }
  catch (error) {
    console.error(error.message)
    process.exitCode=1
  }
}
