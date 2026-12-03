import assert from 'node:assert/strict'
import test from 'node:test'
import { equivalentNumbers, isNumericAnswer, numericKind } from '../src/numeric.js'

test('grades Arabic digits, whole numbers, negatives, decimals and exact fractions',()=>{
  for(const [answer,expected] of [['٠','0'],['٩','9'],['١٢','12'],['١٠٠','100'],['−٥','-5'],['٧٫٥','15/2'],['٢/٤','0.5']]) {
    assert.equal(equivalentNumbers(answer,expected),true)
  }
  for(const incomplete of ['', '-', '12.', '1/', '2/0']) assert.equal(isNumericAnswer(incomplete),false)
  assert.equal(numericKind({type:'text',text:'اذكر اسم مدينة'}),'')
  assert.equal(numericKind({type:'text',text:'ما ناتج 12 ÷ 5؟'}),'fraction')
})
