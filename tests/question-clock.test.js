import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advanceQuestionClock, expireQuestion, pauseQuestionClock, resumeQuestionClock } from '../src/question-clock.js'

function run(seconds=30) {
  return { seconds,pos:0,questions:[{id:'a'},{id:'b'},{id:'c'}],questionDeadline:0,locked:{},expired:{},questionTime:{} }
}
test('per-question seconds follow the question, pause during review and never reset on revisit',()=>{
  const testRun=run()
  resumeQuestionClock(testRun,1000)
  assert.equal(testRun.questionDeadline,31000)
  advanceQuestionClock(testRun,1,11000)
  assert.equal(testRun.questionTime.a,20000)
  assert.equal(testRun.questionDeadline,41000)
  advanceQuestionClock(testRun,0,21000)
  pauseQuestionClock(testRun,24000)
  assert.equal(testRun.questionDeadline,0)
  resumeQuestionClock(testRun,50000)
  assert.equal(testRun.questionDeadline,67000)
})
test('expiration locks only the current question and moves to the next before finishing',()=>{
  const testRun=run(1)
  resumeQuestionClock(testRun,1000)
  assert.equal(expireQuestion(testRun,1999),null)
  assert.equal(expireQuestion(testRun,2000),1)
  assert.equal(testRun.locked.a,true)
  assert.equal(testRun.questionTime.a,0)
  assert.equal(testRun.locked.b,undefined)
  advanceQuestionClock(testRun,2,2000)
  assert.equal(expireQuestion(testRun,3000),'finish')
})

test('last question timeout returns to an unanswered available item only when back is allowed',()=>{
  const testRun={...run(1),options:{back:true},answers:{a:'1'}}
  advanceQuestionClock(testRun,2,1000)
  assert.equal(expireQuestion(testRun,2000),1)
})
