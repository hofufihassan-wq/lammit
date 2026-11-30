const numbers = new Map([
  ['صفر',0], ['واحد',1], ['واحدة',1], ['اثنان',2], ['اثنين',2], ['اثنتان',2], ['اثنتين',2],
  ['ثلاثة',3], ['ثلاث',3], ['اربعة',4], ['اربع',4], ['خمسة',5], ['خمس',5], ['ستة',6], ['ست',6],
  ['سبعة',7], ['سبع',7], ['ثمانية',8], ['ثمان',8], ['تسعة',9], ['تسع',9], ['عشرة',10], ['عشر',10]
])

const operators = {
  '+': '+', زائد: '+',
  '-': '-', ناقص: '-',
  '×': '×', '*': '×', x: '×', في: '×', 'مضروب في': '×',
  '÷': '÷', '/': '÷', على: '÷', قسمة: '÷', 'مقسوم على': '÷'
}
const operand = `[+-]?\\d+(?:\\.\\d+)?|${[...numbers.keys()].join('|')}`
const operation = Object.keys(operators).map(key => key.replace(/[+*]/g, '\\$&')).join('|')
const expression = new RegExp(`^(${operand})\\s*(${operation})\\s*(${operand})(?:\\s*(?:=|يساوي)\\s*(${operand})?)?$`, 'u')
const prompt = /^(?:(?:ما\s+(?:هو\s+)?)?(?:ناتج|حاصل)(?:\s+(?:جمع|طرح|ضرب|قسمة))?|كم(?:\s+(?:يساوي|حاصل|ناتج))?|(?:احسب|اوجد)(?:\s+ناتج)?|هل|صح\s+ام\s+خطا)\s*[:：]?\s*/u
const format = new Intl.NumberFormat('ar-u-nu-arab', { maximumFractionDigits:6, useGrouping:false })
const asNumber = value => numbers.get(value) ?? Number(value)

export function suggestArithmeticExplanation(text) {
  const normalized = text.toLowerCase().trim()
    .replace(/[\u061C\u200E\u200F\u2066-\u2069]/gu, '')
    .replace(/[٠-٩۰-۹]/gu, digit => String(digit.charCodeAt(0) & 15))
    .replace(/[\u064B-\u065F\u0670ـ]/gu, '')
    .replace(/[أإآٱ]/gu, 'ا').replace(/٫/gu, '.').replace(/[−–]/gu, '-')
    .replace(/\s+/gu, ' ').replace(/[؟?!]+$/u, '').trim()
    .replace(prompt, '')
  const match = normalized.match(expression)
  if (!match) return ''
  const [, left, operator, right, equals] = match
  const a = asNumber(left), b = asNumber(right)
  if (Math.abs(a) > 1e9 || Math.abs(b) > 1e9) return ''
  const sign = operators[operator]
  if (sign === '÷' && b === 0) return 'القسمة على صفر غير معرّفة.'
  const result = { '+': () => a + b, '-': () => a - b, '×': () => a * b, '÷': () => a / b }[sign]()
  if (!Number.isFinite(result) || Math.abs(result) > Number.MAX_SAFE_INTEGER) return ''
  const phrases = {
    '+': `نجمع ${format.format(a)} و${format.format(b)}`,
    '-': `نطرح ${format.format(b)} من ${format.format(a)}`,
    '×': `نضرب ${format.format(a)} في ${format.format(b)}`,
    '÷': `نقسم ${format.format(a)} على ${format.format(b)}`
  }
  const approximate = Math.abs(result - Number(result.toFixed(6))) > 1e-10
  const explanation = `${phrases[sign]}، فيكون الناتج ${approximate ? 'نحو ' : ''}${format.format(result)}.`
  if (equals === undefined) return explanation
  const correct = Math.abs(result - asNumber(equals)) < 1e-10
  return `${explanation} المساواة ${correct ? 'صحيحة' : 'غير صحيحة'}.`
}
