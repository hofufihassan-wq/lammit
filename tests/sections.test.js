import assert from 'node:assert/strict'
import test from 'node:test'
import { sectionIds, validateSections } from '../src/sections.js'
import { selectedQuizQuestions } from '../src/quiz-selection.js'

test('nested sections reject cycles and exact selection returns each question once',()=>{
  const sections=[
    {id:'a',parentId:'',name:'الأول'}, {id:'b',parentId:'a',name:'الثاني'}, {id:'c',parentId:'b',name:'الثالث'}
  ]
  assert.deepEqual([...sectionIds(validateSections(sections),'a')],['a','b','c'])
  assert.throws(()=>validateSections([{...sections[0],parentId:'c'},...sections.slice(1)]))
  const questions=[{id:'a',type:'text'},{id:'b',type:'text'},{id:'c',type:'text'}]
  assert.deepEqual(selectedQuizQuestions([{id:'lib',questions}],{ids:['lib','lib'],exact:{lib:['c','a','c']}}).map(q=>q.id),['a','c'])
})

test('nested archives and deleted questions survive a library import',async()=>{
  const {importLibrary}=await import('../src/imports.js')
  const question={id:'question',text:'ما ناتج 1 + 1؟',type:'text',accepted:['2'],points:1,sectionId:'child'}
  const imported=importLibrary({
    name:'الأعداد',sections:[{id:'parent',name:'قسم',parentId:''}],questions:[],
    sectionTrash:[{id:'bin',name:'فرعي',sections:[{id:'child',name:'فرعي',parentId:'parent'}],questions:[question]}],
    questionTrash:[question]
  })
  assert.equal(imported.sectionTrash[0].questions[0].sectionId,'child')
  assert.equal(imported.questionTrash[0].accepted[0],'2')
})

test('moving a legacy math question to a custom section removes it from its previous table',async()=>{
  const {questionFolder}=await import('../src/library-folders.js')
  const q={id:'starter-math-multiply-1-1',text:'ما ناتج 1 × 1؟'}
  assert.deepEqual(questionFolder(q),{operation:'multiply',number:1})
  assert.equal(questionFolder({...q,sectionId:'review'}),null)
  assert.deepEqual(questionFolder({...q,sectionId:'math-multiply-5'}),{operation:'multiply',number:5})
})
