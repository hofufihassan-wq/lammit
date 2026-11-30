import assert from 'node:assert/strict'
import test from 'node:test'
import { correctAnswer, grade, valid } from '../src/model.js'
import { starterLibraries } from '../src/starter-libraries.js'

test('starter libraries contain 300 arithmetic problems and 100 four-choice questions', () => {
  const [math,general] = starterLibraries(100)
  assert.equal(math.questions.length,300)
  assert.equal(general.questions.length,100)
  assert.equal(new Set(general.questions.map(q => q.text)).size,100)
  const allQuestions = [...math.questions,...general.questions]
  assert.equal(new Set(allQuestions.map(q => q.id)).size,400)
  assert.ok(allQuestions.every(valid))
  assert.ok(general.questions.every(q => q.options.length===4 && new Set(q.options.map(o=>o.text)).size===4))
  assert.equal(correctAnswer(general.questions.find(q => q.text.includes('عاصمة المملكة'))),'الرياض')
})

test('every arithmetic table includes all ordered pairs and grades negative Arabic numerals', () => {
  const [math] = starterLibraries(100)
  const keys = new Map(math.questions.map(q => [q.id,q]))
  const operations = {
    multiply:(a,b) => a*b,
    add:(a,b) => a+b,
    subtract:(a,b) => a-b
  }
  for (const [name,calculate] of Object.entries(operations)) {
    for (let a=1;a<=10;a++) {
      for (let b=1;b<=10;b++) {
        const q = keys.get(`starter-math-${name}-${a}-${b}`)
        assert.equal(q.accepted[0],String(calculate(a,b)))
        assert.ok(q.explanation)
      }
    }
  }
  const question = keys.get('starter-math-subtract-1-10')
  const run = {questions:[question],answers:{[question.id]:'−٩'},started:10}
  assert.equal(grade(run,100).rows[0].state,'correct')
})

test('each starter library creation returns independent editable objects', () => {
  const first = starterLibraries(100)
  const next = starterLibraries(100)
  assert.deepEqual(first,next)
  first[0].questions[0].accepted[0] = 'changed'
  first[1].questions[0].options[0].text = 'changed'
  assert.equal(next[0].questions[0].accepted[0],'1')
  assert.notEqual(next[1].questions[0].options[0].text,'changed')
})
