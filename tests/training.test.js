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
