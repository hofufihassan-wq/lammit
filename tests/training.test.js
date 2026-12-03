import assert from 'node:assert/strict'
import test from 'node:test'
import {generateTraining,manualTraining,parseOperands} from '../src/training.js'

test('custom training uses only selected operands and filters unsafe division',()=>{
  assert.deepEqual(parseOperands('٢،٥،٧'),[2,5,7])
  assert.equal(parseOperands('١..١٢').length,12)
  const questions=generateTraining({operations:{divide:{enabled:true,first:'15 20',second:'0 2'}},count:2,fractions:true})
  assert.deepEqual(questions.map(q=>q.accepted[0]),['15/2','10'])
  assert.throws(()=>generateTraining({operations:{divide:{enabled:true,first:'15',second:'0'}},count:1}))
  assert.deepEqual(manualTraining('١٥ ÷ ٢\n2 - 7').map(q=>q.accepted[0]),['15/2','-5'])
  assert.throws(()=>manualTraining('4 / 0'))
})

test('decimal training inputs produce exact results and zero divisors are rejected',()=>{
  const unit=manualTraining('2.5 + 1.5\n1.2 × 0.5')
  assert.deepEqual(unit.map(q=>q.accepted[0]),['4','3/5'])
  const options={operations:{multiply:{enabled:true,first:'1.2',second:'0.5'}},count:1,fractions:true}
  assert.equal(generateTraining(options)[0].accepted[0],'3/5')
  assert.throws(()=>generateTraining({...options,fractions:false}))
})
