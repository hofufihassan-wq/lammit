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
