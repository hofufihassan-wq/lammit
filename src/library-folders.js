export const mathLibraryId='starter-math'
export const generalLibraryId='starter-general'

export const mathOperations=[
  {id:'multiply',title:'جدول الضرب',symbol:'×'},
  {id:'add',title:'جدول الجمع',symbol:'+'},
  {id:'subtract',title:'جدول الطرح',symbol:'−'}
]
export const tableNumbers=Array.from({length:10},(_,i)=>i+1)
export const arabicNumber=new Intl.NumberFormat('ar-SA-u-nu-arab')

export function validFolder(folder) {
  return mathOperations.some(operation=>operation.id===folder?.operation) &&
    tableNumbers.includes(folder.number)
    ? {operation:folder.operation,number:folder.number}
    : null
}
export function questionFolder(question) {
  if (typeof question.sectionId==='string') {
    const section=/^math-(multiply|add|subtract)-(10|[1-9])$/.exec(question.sectionId)
    return section ? {operation:section[1],number:Number(section[2])} : null
  }
  const explicit=validFolder(question.folder)
  if (explicit) return explicit
  const seeded=/^starter-math-(multiply|add|subtract)-(10|[1-9])-(10|[1-9])$/.exec(question.id)
  if (seeded) return {operation:seeded[1],number:Number(seeded[2])}
  // Earlier backup imports regenerated question IDs, so recognize the original exercise text.
  if (typeof question.text!=='string') return null
  const text=question.text.replace(/[\u2066-\u2069]/gu,'').replace(/[٠-٩۰-۹]/gu,n=>String(n.charCodeAt(0)&15))
  const legacy=/^ما ناتج\s+(10|[1-9])\s*([×+−-])\s*(10|[1-9])\s*[؟?]$/u.exec(text)
  if (!legacy) return null
  const operation=mathOperations.find(item=>item.symbol===(legacy[2]==='-'?'−':legacy[2]))
  return {operation:operation.id,number:Number(legacy[1])}
}

export function inMathFolder(question,operation,number) {
  if (!operation) return true
  const folder=questionFolder(question)
  if (operation==='other') return !folder
  return folder?.operation===operation && (!number || folder.number===number)
}
