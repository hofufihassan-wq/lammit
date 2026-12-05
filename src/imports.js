import { validateSections } from './sections.js'
import { validFolder } from './library-folders.js'
import { choice, id, normalize, question, valid } from './model.js'
export const columns = ['type','question','options','answer','points','explanation','manual']
export const template = [
  ['boolean','العدد 10 أكبر من العدد 5','','صح',1,'',false],
  ['choice','ما ناتج 8 × 7؟','54|56|48|64',2,1,'ثمانية في سبعة يساوي 56',false],
  ['text','ما عاصمة السعودية؟','','الرياض|مدينة الرياض',1,'',false],
]
export const csv = rows => rows.map(row => row.map(value => '"' + String(value ?? '').replaceAll('"','""') + '"').join(',')).join('\n')
function parseCSV(text) {
  const rows = [[]]
  let field = '', quoted = false
  for (let i=0;i<text.length;i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i+1] === '"') { field += '"'; i++ }
      else quoted = !quoted
    } else if (!quoted && (c === ',' || c === '\n')) {
      rows.at(-1).push(field); field = ''
      if (c === '\n') rows.push([])
    } else if (c !== '\r' || quoted) field += c
  }
  if (quoted) throw new Error('علامة اقتباس غير مغلقة في CSV.')
  rows.at(-1).push(field)
  return rows.filter(row => row.some(x => String(x ?? '').trim()))
}
export async function readQuestions({file,text}) {
  if (file && /\.xlsx$/i.test(file.name)) {
    const {readSheet} = await import('read-excel-file/browser')
    return fromRows(await readSheet(file))
  }
  const input = (file ? await file.text() : text).replace(/^\uFEFF/,'').trim()
  if (input.startsWith('[') || input.startsWith('{')) {
    const data = JSON.parse(input)
    if (Array.isArray(data)) return data
    if (Array.isArray(data.questions)) return data.questions
    throw new Error('ملف JSON لا يحتوي على قائمة أسئلة.')
  }
  return fromRows(parseCSV(input))
}
function fromRows(rows) {
  if (!rows.length) return []
  const [head,...body] = rows
  const keys = head.map(x => String(x).trim().toLowerCase())
  if (!keys.includes('type') || !keys.includes('question')) throw new Error('استخدم ترويسة قالب CSV.')
  return body.map(row => Object.fromEntries(keys.map((key,i) => [key,row[i]])))
}
export function previewQuestions(rows, existing) {
  const seen = new Set(existing.map(q => normalize(q.text,true)))
  return rows.map(row => {
    if (!row || !['boolean','choice','text'].includes(row.type)) return {state:'error', name:row?.text || row?.question || '', reason:'نوع السؤال غير مدعوم'}
    const q = question(row.type)
    const split = value => String(value ?? '').split('|').map(x => x.trim()).filter(Boolean)
    Object.assign(q, {text:String(row.question ?? row.text ?? '').trim(), points:Number(row.points ?? 1),
      explanation:String(row.explanation ?? ''), note:String(row.note ?? ''), image:safeImage(row.image),
      manual:row.manual === true || String(row.manual).toLowerCase() === 'true', flexible:row.flexible !== false})
    if (['easy','medium','hard'].includes(row.difficulty)) q.difficulty=row.difficulty
    if (typeof row.category==='string') q.category=row.category.slice(0,100)
    if (typeof row.tags==='string') q.tags=row.tags.slice(0,200)
    if (typeof row.libraryId==='string') q.libraryId=row.libraryId
    if (['integer','decimal','fraction','text'].includes(row.numeric)) q.numeric=row.numeric
    if (q.type === 'text') q.accepted = Array.isArray(row.accepted) ? row.accepted.map(String) : split(row.answer)
    else if (Array.isArray(row.options) && row.options.every(o => o && typeof o === 'object')) {
      const ids=row.options.filter(option=>option.id!=null).map(option=>option.id)
      if (new Set(ids).size!==ids.length) return {state:'incomplete',name:q.text,reason:'معرّفات الخيارات مكررة'}
      q.options = row.options.map(o => ({...choice(String(o.text ?? '')),image:safeImage(o.image)}))
      q.correct = q.options[row.options.findIndex(o => o.id === row.correct)]?.id || ''
    } else {
      if (q.type === 'choice') q.options = split(row.options).map(choice)
      const key = String(row.answer ?? '').trim()
      const index = q.type === 'choice' && /^\d+$/.test(key) ? Number(key) - 1 : q.options.findIndex(o => o.text === key)
      q.correct = q.options[index]?.id || ''
    }
    if (!valid(q)) return {state:'incomplete',name:q.text,reason:'راجع النص والخيارات والإجابة والدرجة'}
    const key = normalize(q.text,true)
    if (seen.has(key)) return {state:'duplicate',name:q.text,reason:'النص مكرر'}
    seen.add(key)
    return {state:'valid',name:q.text,q}
  })
}
export const safeImage = value => typeof value === 'string' && /^data:image\/(png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/.test(value) ? value : ''
export function importLibrary(raw,{preserveIds=false}={}) {
  if (typeof raw?.name !== 'string' || !raw.name.trim() || !Array.isArray(raw.questions)) throw new Error('تنسيق المكتبة غير صالح.')
  const sections=raw.sections===undefined ? undefined : validateSections(raw.sections)
  const sectionKeys=new Set(sections?.map(section=>section.id))
  const used=new Set()
  function parseQuestion(row,keys,allowMissing=false) {
    const item=previewQuestions([row],[])[0]
    if (item.state!=='valid') throw new Error('تحتوي المكتبة على سؤال غير صالح.')
    if (preserveIds && typeof row.id==='string' && row.id &&
        !['__proto__','constructor','prototype'].includes(row.id) && !used.has(row.id)) {
      item.q.id=row.id
      used.add(row.id)
    }
    const folder=validFolder(row.folder)
    if (folder) item.q.folder=folder
    if (typeof row.sectionId==='string') {
      if (keys && row.sectionId && !keys.has(row.sectionId)) {
        if (!allowMissing) throw new Error('يوجد سؤال مرتبط بقسم غير موجود.')
        item.q.sectionId=''
      } else item.q.sectionId=row.sectionId
    }
    return item.q
  }
  if ((raw.questionTrash!==undefined && !Array.isArray(raw.questionTrash)) ||
      (raw.sectionTrash!==undefined && !Array.isArray(raw.sectionTrash))) throw new Error('سلة المحذوفات غير صالحة.')
  const trash=raw.sectionTrash || []
  if (trash.some(entry=>typeof entry?.name!=='string' || !Array.isArray(entry.sections) || !Array.isArray(entry.questions))) {
    throw new Error('سلة الأقسام غير صالحة.')
  }
  const combined=validateSections([...(sections || []),...trash.flatMap(entry=>entry.sections)])
  const allKeys=new Set(combined.map(section=>section.id))
  const questions=raw.questions.map(row=>parseQuestion(row,sections ? sectionKeys : null))
  const sectionTrash=trash.map(entry=>{
    const own=new Set(entry.sections.map(section=>section.id))
    return {id:id(),name:entry.name.slice(0,100),sections:combined.filter(section=>own.has(section.id)),
      questions:entry.questions.map(row=>parseQuestion(row,own))}
  })
  return {id:id(),name:raw.name.trim(),description:String(raw.description ?? ''), color:/^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : '#8b7cf6',
    icon:String(raw.icon ?? 'book'),image:safeImage(raw.image),updated:Date.now(),sections,sectionTrash,
    questions,
    questionTrash:(raw.questionTrash || []).map(row=>parseQuestion(row,sections ? allKeys : null,true))}
}
