import { arabicNumber, mathLibraryId, mathOperations, questionFolder, tableNumbers } from './library-folders.js'

const mathSection=(op,number)=>`math-${op}${number ? '-'+number : ''}`

export function librarySections(library) {
  if (Array.isArray(library.sections)) return library.sections
  if (library.id!==mathLibraryId) return []
  return mathOperations.flatMap(op=>[
    {id:mathSection(op.id),name:op.title,parentId:''},
    ...tableNumbers.map(number=>({id:mathSection(op.id,number),name:'جدول '+arabicNumber.format(number),parentId:mathSection(op.id)}))
  ])
}

export function sectionTrail(sections,sectionId) {
  const byId=new Map(sections.map(section=>[section.id,section]))
  const trail=[]
  const visited=new Set()
  while (sectionId && byId.has(sectionId) && !visited.has(sectionId)) {
    visited.add(sectionId)
    const section=byId.get(sectionId)
    trail.unshift(section)
    sectionId=section.parentId
  }
  return trail
}

export function sectionIds(sections,root) {
  const children=new Map()
  for (const section of sections) {
    if (!children.has(section.parentId)) children.set(section.parentId,[])
    children.get(section.parentId).push(section.id)
  }
  const ids=new Set([root])
  const pending=[root]
  while (pending.length) {
    for (const child of children.get(pending.pop()) || []) {
      if (!ids.has(child)) { ids.add(child);pending.push(child) }
    }
  }
  return ids
}

export function questionSection(library,question) {
  if (typeof question.sectionId==='string') return question.sectionId
  const folder=library.id===mathLibraryId && questionFolder(question)
  return folder ? mathSection(folder.operation,folder.number) : ''
}

export function validateSections(value) {
  if (!Array.isArray(value)) throw new Error('تنسيق أقسام المكتبة غير صالح.')
  const seen=new Set()
  const sections=value.map(section=>{
    if (typeof section?.id!=='string' || !section.id || seen.has(section.id) ||
      typeof section.name!=='string' || !section.name.trim() || typeof section.parentId!=='string') {
      throw new Error('يوجد قسم غير صالح أو معرّف قسم مكرر.')
    }
    seen.add(section.id)
    return {id:section.id,name:section.name.trim().slice(0,100),parentId:section.parentId}
  })
  for (const section of sections) {
    const trail=sectionTrail(sections,section.id)
    if (trail[0]?.parentId) throw new Error('يوجد قسم مرتبط بنفسه أو بأب غير موجود.')
  }
  return sections
}
