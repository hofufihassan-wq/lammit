import assert from 'node:assert/strict'
import test from 'node:test'
import { cleanLevel, levelOutcome, passedLevels, quizTime, requiredLevel, timeFields } from '../src/levels.js'
import { importLibrary } from '../src/imports.js'

test('level preferences normalize exact questions, multiple math tables, and total time',()=>{
  const level=cleanLevel({
    id:'one',name:' الأول ',ids:['math','math','my-library'],description:' أساسيات ',pass:80,reward:' نجمة ',
    exact:{'my-library':['a','a','b'],unused:['q']},mathSelection:{tablesByOperation:{multiply:[3,2,3],add:[9]}},
    time:185,count:6,shuffle:true,color:'#776655',icon:'star'
  })
  assert.equal(level.name,'الأول')
  assert.deepEqual(level.ids,['math','my-library'])
  assert.deepEqual(level.exact,{'my-library':['a','b']})
  assert.deepEqual(level.mathSelection.tablesByOperation,{multiply:[2,3],add:[9]})
  assert.equal(level.reward,'نجمة')
  assert.equal(quizTime(timeFields(level.time)),185)
  assert.equal(timeFields(180).timeCustom,false)
  assert.equal(timeFields(185).timeCustom,true)
  assert.ok(Number.isNaN(quizTime({timeMinutes:2,timeSeconds:60})))
})

test('level prerequisites use fully graded unrounded scores per participant',()=>{
  const levels=[['a','active'],['archived','archived'],['b','active'],['c','active']].map(([id,status])=>({id,status}))
  const bank=(participantId,id,points,state='correct')=>({
    participantId,levelInfo:{id,pass:75},questions:[{points:100}],rows:[{points,state}]
  })
  const results=[
    bank('one','a',74.99),bank('one','a',100,'pending'),bank('one','b',90),
    bank('two','a',75),bank('three','a',90)
  ]
  assert.deepEqual(results.slice(0,3).map(levelOutcome),['failed','pending','passed'])
  assert.deepEqual([...passedLevels(results,'one')],['b'])
  assert.equal(requiredLevel(levels,'b',passedLevels(results,'two')),null)
  assert.equal(requiredLevel(levels,'c',passedLevels(results,'two')).id,'b')
  assert.equal(requiredLevel(levels,'b',new Set()).id,'a')
  assert.equal(requiredLevel(levels,'b',passedLevels(results,'one')),null)
})

test('full workspace import retains exact question IDs while standalone copies generate new IDs',()=>{
  const library={name:'تدريب',questions:[{id:'math-11',type:'text',text:'1+1',accepted:['2'],points:1}]}
  assert.equal(importLibrary(library,{preserveIds:true}).questions[0].id,'math-11')
  assert.notEqual(importLibrary(library).questions[0].id,'math-11')
})
