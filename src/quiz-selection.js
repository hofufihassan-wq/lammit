import { generalLibraryId, mathLibraryId, mathOperations, questionFolder, tableNumbers } from './library-folders.js'
import { generalQuestions } from './starter-general-questions.js'

const types = new Set(['choice','boolean','text'])
const operations = [...mathOperations.map(item=>item.id),'other']
const truthPattern = [true,false,true,false,false,true,false,true,true,false]
const generalCatalog = new Map(generalQuestions.map(([text,...answers],index) => [text,{answers,index}]))
const ltr = value => `\u2066${value}\u2069`
const plainNumber = value => value.replace(/[\u2066-\u2069]/gu,'')
  .replace(/[٠-٩۰-۹]/gu,n => String(n.charCodeAt(0)&15)).replaceAll('−','-').trim()

function withOptions(question,type,text,choices,correct,explanation = question.explanation) {
  const options=choices.map((choice,index)=>({id:`${question.id}-${type}-${index}`,text:String(choice),image:''}))
  return {...question,sourceId:question.id,type,text,options,correct:options[correct].id,accepted:[],manual:false,explanation}
}

function mathFormat(question,type) {
  if (question.type!=='text' || typeof question.text!=='string' || question.manual || !Array.isArray(question.accepted) || !question.accepted.length) return null
  const match=/^ما ناتج\s+(10|[1-9])\s*([×+-])\s*(10|[1-9])\s*[؟?]$/u.exec(plainNumber(question.text))
  if (!match) return null
  const a=Number(match[1]), b=Number(match[3]), symbol=match[2]
  const result=symbol==='×' ? a*b : symbol==='+' ? a+b : a-b
  if (!question.accepted.every(answer=>typeof answer==='string' && plainNumber(answer)===String(result))) return null

  const individual=[a+b,a-b,a*b,b-a,result-b,result+a,result-2,result+1,result-1,result+2,result+3]
  const candidates=[...new Set(individual.filter(n=>n!==result && (symbol==='-' || n>=0)))]
  const offset=(a*17+b*31+symbol.charCodeAt(0)) % candidates.length
  const distractors=[...candidates.slice(offset),...candidates.slice(0,offset)].slice(0,3)

  if (type==='choice') {
    const index=(a*13+b*7+symbol.charCodeAt(0))%4
    const choices=[...distractors]
    choices.splice(index,0,result)
    return withOptions(question,'choice',question.text,choices,index)
  }
  if (type==='boolean') {
    const trueStatement=truthPattern[(b-1+a*3+symbol.charCodeAt(0))%10]
    const proposed=trueStatement ? result : distractors[0]
    const operator=symbol==='-' ? '−' : symbol
    const text=`هل العبارة صحيحة؟ ${ltr(`${a} ${operator} ${b} = ${String(proposed).replace('-','−')}`)}`
    return withOptions(question,'boolean',text,['صح','خطأ'],trueStatement?0:1)
  }
  return null
}

function generalFormat(question,type) {
  if (question.type!=='choice') return null
  const original=generalCatalog.get(question.text)
  const correct=question.options?.find(option=>option.id===question.correct)
  if (!original || correct?.text!==original.answers[0]) return null

  if (type==='text' && /^\d+$/u.test(correct.text)) {
    return {...question,type:'text',options:[],correct:'',accepted:[correct.text],manual:false,flexible:true}
  }
  if (type==='boolean') {
    const trueStatement=truthPattern[original.index%10]
    const index=1+Math.floor(original.index/10)%3
    const proposed=trueStatement ? correct.text : original.answers[index]
    const text=`السؤال: ${question.text} · الإجابة المقترحة: ${proposed}`
    const explanation=question.explanation || `الإجابة الصحيحة: ${correct.text}.`
    return withOptions(question,'boolean',text,['صح','خطأ'],trueStatement?0:1,explanation)
  }
  return null
}

export function filterQuestionsByType(questions,type,libraryId) {
  const source=questions || []
  if (!types.has(type)) return source
  return source.flatMap(question=>{
    if (question.type===type) return [question]
    const converted=libraryId===mathLibraryId ? mathFormat(question,type)
      : libraryId===generalLibraryId ? generalFormat(question,type) : null
    return converted ? [converted] : []
  })
}

export function mathTables(selection) {
  const tables=selection?.tablesByOperation
  if (tables && typeof tables==='object' && !Array.isArray(tables)) {
    return Object.fromEntries(operations.filter(operation=>Array.isArray(tables[operation])).map(operation=>[
      operation,operation==='other' ? [] : tableNumbers.filter(number=>tables[operation].includes(number))
    ]))
  }
  const {operation,number}=selection || {}
  if (!operations.includes(operation)) return {}
  return {[operation]:operation!=='other' && tableNumbers.includes(number) ? [number] : []}
}

export function questionLevel(question,libraryId) {
  if (['easy','medium','hard'].includes(question.difficulty)) return question.difficulty
  const number=(question.libraryId || libraryId)===mathLibraryId ? questionFolder(question)?.number : 0
  return number ? (number<=3 ? 'easy' : number<=7 ? 'medium' : 'hard') : ''
}

export function filterQuizQuestions(questions,form,libraryId) {
  const level=form.level
  const scoped=level ? questions.filter(question=>questionLevel(question,libraryId)===level) : questions
  return filterQuestionsByType(scoped,form.questionType ?? form.options?.questionType,libraryId)
}

export function quizLibraryQuestions(library,form={}) {
  let questions=library?.questions || []
  if (library?.id===mathLibraryId) {
    const tables=mathTables(form.mathSelection)
    if (Object.keys(tables).length) {
      questions=questions.filter(question=>{
        const folder=questionFolder(question)
        const selected=tables[folder?.operation || 'other']
        return selected && (!selected.length || selected.includes(folder?.number))
      })
    }
  }
  const formatted=filterQuizQuestions(questions,form,library?.id)
  const ids=form.exact?.[library?.id]
  const exact=Array.isArray(ids) ? new Set(ids) : null
  return exact ? formatted.filter(q=>exact.has(q.sourceId || q.id)) : formatted
}

export function selectedQuizQuestions(libraries,form={},withLibraryId=false) {
  const byId=new Map(libraries.map(library=>[library.id,library]))
  return [...new Set(form.ids || [])].flatMap(id=>{
    const questions=quizLibraryQuestions(byId.get(id),form)
    return withLibraryId ? questions.map(question=>({...question,libraryId:id})) : questions
  })
}
