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

test('old prompt spellings are recognized and graded with the same exact numeric parser',async()=>{
  const {arithmeticParts,calculateExercise,numericAdvanceFor,numericPreferences}=await import('../src/numeric.js')
  const examples=['5 × 7','5 * 7','5x7','٥ × ٧','كم ناتج 5 × 7؟','احسب 5 × 7','5 × 7 = ؟']
  for(const text of examples) {
    assert.equal(numericKind({text,type:'text'}),'integer')
    assert.equal(calculateExercise(arithmeticParts(text)),'35')
  }
  assert.equal(calculateExercise(arithmeticParts('9 - 14')),'-5')
  assert.equal(calculateExercise(arithmeticParts('15 ÷ 2')),'15/2')
  assert.equal(calculateExercise(arithmeticParts('٢٫٥ + ١٫٥')),'4')
  assert.equal(calculateExercise(arithmeticParts('2 / 0')),null)
  assert.equal(numericKind({text:'اذكر مثالاً على 5 × 7',type:'text'}),'')
  assert.equal(numericKind({text:'مسألة بصيغة خاصة',numeric:'decimal',type:'text'}),'decimal')
  assert.equal(numericAdvanceFor(numericPreferences(),'speed'),true)
  assert.equal(numericAdvanceFor(numericPreferences(),'normal'),false)
  assert.equal(numericAdvanceFor(numericPreferences({numericAdvance:false}),'practice'),false)
  assert.equal(numericPreferences({numericAdvance:true,practiceAdvance:false},'practice').numericAdvance,false)
})
