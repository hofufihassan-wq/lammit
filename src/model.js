import { equivalentNumbers, isNumericAnswer, numericKind, numericPreferences } from './numeric.js'
import { audioDefaults } from './audio-policy.js'
import { defaultCoffee, defaultDark, defaultLight } from './appearance.js'
import { defaultWheelChance } from './reward-wheel.js'

export const id = () => crypto.randomUUID()
export const copy = value => JSON.parse(JSON.stringify(value))
export const labels = { boolean: 'صح أو خطأ', choice: 'اختيار من متعدد', text: 'إجابة كتابية' }
export const statuses = { correct:'صحيحة', wrong:'خاطئة', blank:'متروكة', pending:'بانتظار التصحيح' }
export const quizLevels = { easy:'المستوى الأول', medium:'المستوى الثاني', hard:'المستوى الثالث' }
export const flags = {
  shuffle:'خلط الأسئلة', shuffleOptions:'خلط الخيارات', back:'السماح بالرجوع', skip:'السماح بالتخطي',
  edit:'السماح بتعديل الإجابة', mark:'علامة المراجعة', map:'خريطة الأسئلة', progress:'مخطط التقدم بجانب الاسم',
  count:'عداد الأسئلة', clock:'إظهار المؤقت', autosave:'الحفظ التلقائي', effects:'المؤثرات البصرية'
}
export const preferences = {
  theme:'dark', darkAccent:defaultDark, lightAccent:defaultLight, coffeeShade:defaultCoffee, font:100, motion:true, effects:true, shuffle:false, shuffleOptions:false,
  back:true, skip:true, edit:true, mark:true, map:true, progress:true, count:true, clock:true,
  ...numericPreferences(),
  autosave:true, sequentialLevels:false, ...audioDefaults,
  explanations:true, charts:true, duration:true, celebrate:true, reward:'confetti', rewardText:'',
  wheelPrizes:null, wheelSecond:'', wheelPin:'', wheelChance:defaultWheelChance, review:true, reviewLayout:'list'
}
export const choice = (text = '') => ({ id:id(), text, image:'' })
export function question(type = 'choice') {
  const options = type === 'boolean' ? [choice('صح'), choice('خطأ')] : type === 'choice' ? Array.from({length:4}, () => choice()) : []
  return { id:id(), type, text:'', image:'', points:1, options, correct:'', accepted:[''], manual:false, flexible:true, explanation:'', note:'' }
}
export function valid(q) {
  return Boolean(labels[q.type] && typeof q.text === 'string' && q.text.trim() &&
    Number.isFinite(q.points) && q.points > 0 &&
    (q.type === 'text' ? q.manual || (Array.isArray(q.accepted) && q.accepted.some(x => typeof x === 'string' && x.trim()))
      : Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 6 &&
        q.options.every(o => typeof o.text === 'string' && (o.text.trim() || o.image)) &&
        q.options.some(o => o.id === q.correct)))
}
export function normalize(value, flexible) {
  let text = value.trim().replace(/\s+/gu, ' ').toLowerCase().normalize('NFC')
    .replace(/[٠-٩۰-۹]/gu, c => String(c.charCodeAt(0) & 15))
  if (flexible) text = text.replace(/[\u064B-\u065F\u0670ـ]/gu, '').replace(/[أإآٱ]/gu,'ا').replace(/ى/gu,'ي').replace(/ة/gu,'ه')
  return text
}
export function shuffled(input) {
  const result = [...input]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function createRun({name, avatar, libraries, title, questions, options, limit, minutes=0, seconds=0}) {
  const started = Date.now()
  const ordered = options.shuffle ? shuffled(questions) : questions
  const snapshot = copy(ordered.slice(0, limit))
  for (const q of snapshot) {
    const kind=numericKind(q)
    if (kind) q.numeric=kind
  }
  if (options.shuffleOptions) snapshot.forEach(q => { if (q.type === 'choice') q.options = shuffled(q.options) })
  return { id:id(), name, avatar, libraries, title, questions:snapshot, options:copy(options), minutes,
    started, deadline:minutes ? started + minutes * 60000 : 0, seconds, questionDeadline:seconds ? started + seconds*1000 : 0, questionTime:{}, expired:{}, pos:0, answers:{}, locked:{}, marked:[] }
}
export const answered = (value,q) => numericKind(q) ? isNumericAnswer(value) : Boolean(value?.trim())
export function answerCorrect(q,answer) {
  if (q.type!=='text') return q.correct===answer
  return numericKind(q) ? q.accepted.some(value=>equivalentNumbers(value,answer)) :
    q.accepted.some(value=>normalize(value,q.flexible)===normalize(answer,q.flexible))
}
export function grade(run, now = Date.now()) {
  const rows = run.questions.map(q => {
    const answer = run.answers[q.id] || ''
    if (!answered(answer,q)) return { state:'blank', points:0 }
    if (q.type === 'text' && q.manual) return { state:'pending', points:0 }
    const correct = answerCorrect(q,answer)
    return { state:correct ? 'correct' : 'wrong', points:correct ? q.points : 0 }
  })
  return { ...copy(run), rows, ended:now, elapsed:Math.max(0, Math.round((Math.min(now, run.deadline || now) - run.started) / 1000)) }
}
export function summary(result) {
  const counts = { correct:0, wrong:0, blank:0, pending:0 }
  let points = 0
  result.rows.forEach(row => { counts[row.state]++; points += row.points })
  const possible = result.questions.reduce((sum,q) => sum + q.points, 0)
  const percent=possible && points>0
    ? points>=possible ? 100 : Math.max(1,Math.min(99,Math.round(100 * points / possible)))
    : 0
  return { ...counts, points, possible, percent }
}
export const displayAnswer = (q,value) => q.type === 'text' ? value : q.options.find(o => o.id === value)?.text || (value ? 'خيار مصوّر' : '')
export const correctAnswer = q => q.type === 'text' ? q.accepted.filter(Boolean).join(' / ') : displayAnswer(q,q.correct)
export const validTimestamp=value=>Number.isFinite(value) && Math.abs(value)<=8640000000000000
const dateFormat=new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{dateStyle:'medium',timeStyle:'short'})
export const date=value=>validTimestamp(value) ? dateFormat.format(value) : '—'
export const duration = seconds => `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
