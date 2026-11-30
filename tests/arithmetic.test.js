import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestArithmeticExplanation } from '../src/arithmetic.js'

test('suggests explanations for Arabic and numeric arithmetic', () => {
  assert.equal(suggestArithmeticExplanation('١ + ١؟'), 'نجمع ١ و١، فيكون الناتج ٢.')
  assert.equal(suggestArithmeticExplanation('ناتج اثنين في ثلاثة؟'), 'نضرب ٢ في ٣، فيكون الناتج ٦.')
  assert.match(suggestArithmeticExplanation('كم يساوي ١ − ٩؟'), /الناتج .*−?[-−]٨/)
  assert.match(suggestArithmeticExplanation('ما ناتج ١ ÷ ٣؟'), /نحو ٠٫٣٣٣٣٣٣/)
  assert.equal(suggestArithmeticExplanation('٨ / ٠؟'), 'القسمة على صفر غير معرّفة.')
  assert.match(suggestArithmeticExplanation('كم حاصل 9 / 3'), /الناتج ٣/)
})

test('checks complete equations and leaves other questions alone', () => {
  assert.match(suggestArithmeticExplanation('هل 2 * 3 = 6؟'), /المساواة صحيحة/)
  assert.match(suggestArithmeticExplanation('صح أم خطأ: ٢ × ٣ = ٤؟'), /المساواة غير صحيحة/)
  assert.match(suggestArithmeticExplanation('٧ + ٣ = ؟'), /الناتج ١٠/)
  assert.match(suggestArithmeticExplanation('ما ناتج \u2066٤ × ٢\u2069؟'), /الناتج ٨/)
  assert.equal(suggestArithmeticExplanation('ما عاصمة المملكة؟'), '')
  assert.equal(suggestArithmeticExplanation('اكتب جوابًا إذا رأيت ١ + ١ في الكتاب'), '')
  assert.equal(suggestArithmeticExplanation('١ + ٢ × ٣؟'), '')
})
