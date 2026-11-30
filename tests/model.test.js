import assert from 'node:assert/strict'
import {test} from 'node:test'
import {choice, createRun, grade, normalize, preferences, question, summary} from '../src/model.js'
import {csv, columns, template, readQuestions, previewQuestions} from '../src/imports.js'

test('Arabic normalization compares both numeral forms and optional Arabic spelling',()=>{
  assert.equal(normalize('  إِجَابَة   ١۲  ',true),'اجابه 12')
  assert.equal(normalize('  إِجَابَة   ١۲  ',false),'إِجَابَة 12')
})
test('snapshots preserve answer keys with shuffle and library edits; grading is weighted',()=>{
  const first=question('choice')
  Object.assign(first,{text:'a',options:[choice('x'),choice('y')],points:3})
  first.correct=first.options[1].id
  const manual={...question('text'),text:'b',manual:true,points:2}
  const blank={...question('text'),text:'c',accepted:['yes']}
  const run=createRun({name:'Test',title:'Test',questions:[first,manual,blank],options:{...preferences,shuffle:true,shuffleOptions:true},limit:3,minutes:5})
  run.answers[first.id]=first.correct
  run.answers[manual.id]='essay'
  first.options[1].text='changed'
  assert.equal(run.questions.find(q=>q.id===first.id).options.find(o=>o.id===first.correct).text,'y')
  const result=grade(run,run.deadline+5000)
  assert.equal(result.elapsed,300)
  assert.deepEqual(summary(result),{correct:1,wrong:0,blank:1,pending:1,points:3,possible:6,percent:50})
})
test('bulk preview distinguishes incomplete, duplicates and unsupported types',async()=>{
  const rows=await readQuestions({text:csv([columns,...template,template[0],['text',''],['bad','Other']])})
  assert.deepEqual(previewQuestions(rows,[]).map(x=>x.state),['valid','valid','valid','duplicate','incomplete','error'])
})
