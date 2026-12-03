import { question, shuffled } from './model.js'
import { arithmeticParts, calculateExercise, isNumericAnswer, numericText } from './numeric.js'

export const trainingOperations=[
  {id:'add',label:'الجمع',symbol:'+'},{id:'subtract',label:'الطرح',symbol:'−'},
  {id:'multiply',label:'الضرب',symbol:'×'},{id:'divide',label:'القسمة',symbol:'÷'}
]
const maxQuestions=1000
const operandFormat=new Intl.NumberFormat('en-US',{useGrouping:false,maximumFractionDigits:20})
const integer=value=>Number.isInteger(value) && Math.abs(value)<=1000000

export function parseOperands(input) {
  const value=numericText(input.replace(/[,،]/gu,' '))
  const range=/^([+-]?\d+)\s*\.\.\s*([+-]?\d+)$/u.exec(value)
  if (range) {
    const first=Number(range[1]), last=Number(range[2])
    if (!integer(first) || !integer(last) || last<first || last-first>=300) throw new Error('استخدم نطاقًا تصاعديًا لا يتجاوز ٣٠٠ رقم.')
    return Array.from({length:last-first+1},(_,index)=>first+index)
  }
  const values=value.split(/\s+/u)
  if (values.length>300 || values.some(item=>!isNumericAnswer(item) || !Number.isFinite(Number(item)) || Math.abs(Number(item))>1000000 || item.length>16)) {
    throw new Error('أدخل أعدادًا مفصولة بمسافة أو نطاقًا صحيحًا مثل 1..12.')
  }
  return [...new Set(values.map(Number))]
}

function problem(operation,a,b,{negative=true,fractions=true}={}) {
  if (operation.id==='divide' && b===0) return null
  const left=operandFormat.format(a), right=operandFormat.format(b)
  const decimal=!Number.isInteger(a) || !Number.isInteger(b)
  const approximate=operation.id==='add' ? a+b : operation.id==='subtract' ? a-b : operation.id==='multiply' ? a*b : a/b
  const answer=decimal || !Number.isInteger(approximate) ?
    calculateExercise({left,right,operator:operation.symbol==='−' ? '-' : operation.symbol}) : String(approximate)
  if (!answer || (!negative && answer.startsWith('-')) || (!fractions && answer.includes('/'))) return null
  return {
    text:`ما ناتج \u2066${left} ${operation.symbol} ${right}\u2069؟`,
    answer,numeric:answer.includes('/') ? 'fraction' : 'integer'
  }

}
const materialize=({text,answer,numeric})=>({...question('text'),text,accepted:[answer],numeric})

export function generateTraining({operations,count,shuffle,repeat,negative,fractions}) {
  if (!Number.isInteger(count) || count<1 || count>maxQuestions) throw new Error('حدد عددًا بين ١ و١٠٠٠ مسألة.')
  const pools=trainingOperations.flatMap(operation=>{
    const inputs=operations[operation.id]
    if (!inputs?.enabled) return []
    const first=parseOperands(inputs.first), second=parseOperands(inputs.second)
    return [first.flatMap(a=>second.map(b=>problem(operation,a,b,{negative,fractions})).filter(Boolean))]
  })
  if (!pools.length || pools.some(pool=>!pool.length)) throw new Error('اختر عملية تحتوي على مسائل صالحة ضمن القيود المحددة.')
  const total=pools.reduce((sum,pool)=>sum+pool.length,0)
  if (!repeat && count>total) throw new Error(`يوجد ${total} مسألة مختلفة ضمن هذه الإعدادات.`)
  const selection=[]
  const ordered=pools.map(pool=>shuffle ? shuffled(pool) : pool)
  const indexes=ordered.map(()=>0)
  while (selection.length<count) {
    for (const [index,pool] of ordered.entries()) {
      if (selection.length===count) break
      if (repeat || indexes[index]<pool.length) selection.push(pool[indexes[index]++%pool.length])
    }
  }
  return (shuffle ? shuffled(selection) : selection).map(materialize)
}

export function manualTraining(text) {
  const lines=text.split(/\n/u).filter(line=>line.trim())
  if (!lines.length || lines.length>maxQuestions) throw new Error('أدخل من ١ إلى ١٠٠٠ مسألة.')
  return lines.map((line,index)=>{
    const parts=arithmeticParts(line)
    const answer=calculateExercise(parts)
    if (answer===null) throw new Error(`راجع المسألة رقم ${index+1}. استخدم صيغة مثل 15 ÷ 2 وتجنّب القسمة على صفر.`)
    return materialize({
      text:`ما ناتج \u2066${parts.expression}\u2069؟`,
      answer,numeric:answer.includes('/') ? 'fraction' : 'integer'
    })
  })
}

export function trainingTemplate(input={}) {
  const operations=Object.fromEntries(trainingOperations.map((operation,index)=>{
    const saved=input.options?.operations?.[operation.id]
    return [operation.id,{
      enabled:typeof saved?.enabled==='boolean' ? saved.enabled : index===0,
      first:typeof saved?.first==='string' ? saved.first.slice(0,3000) : '1..10',
      second:typeof saved?.second==='string' ? saved.second.slice(0,3000) : '1..10'
    }]
  }))
  const count=input.options?.count
  return {
    title:typeof input.title==='string' && input.title.trim() ? input.title.trim().slice(0,100) : 'تدريب مخصص',
    mode:input.mode==='manual' ? 'manual' : 'generate',
    manual:typeof input.manual==='string' ? input.manual.slice(0,50000) : '',
    options:{operations,count:Number.isInteger(count) && count>=1 && count<=maxQuestions ? count : 10,
      shuffle:input.options?.shuffle===true,repeat:input.options?.repeat===true,
      negative:input.options?.negative===true,fractions:input.options?.fractions===true}
  }
}
