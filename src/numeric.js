export const numericDelays = [500,1000,1500,2000]
export const defaultNumericDelay = 1000
const kinds=['integer','decimal','fraction']
const stripDirection=value=>String(value ?? '').replace(/[\u061c\u200e\u200f\u2066-\u2069]/gu,'')
export const numericText = value => stripDirection(value).trim()
  .replace(/[٠-٩۰-۹]/gu,digit=>String(digit.charCodeAt(0)&15)).replace(/[−–]/gu,'-').replace(/[٫,]/g,'.')

const digit='[0-9٠-٩۰-۹]'
const operand='[+−–-]?(?:'+digit+'+(?:[.,٫]'+digit+'+)?|[.,٫]'+digit+'+)'
const exercise=new RegExp('^((?:(?:كم\\s+(?:ناتج|حاصل)|ما\\s+(?:هو\\s+)?(?:ناتج|حاصل)|احسب|أحسب|أوجد|اوجد)\\s*[:：]?\\s*)?)'+
  '(('+operand+')\\s*([+×*xX÷/−–-])\\s*('+operand+'))(\\s*(?:=\\s*)?[؟?]?)$','u')

export function arithmeticParts(text) {
  const match=exercise.exec(stripDirection(text).trim())
  if (!match) return null
  const [,before,expression,left,operator,right,after]=match
  const sign=({'*':'×',x:'×',X:'×','/':'÷','−':'-','–':'-'})[operator] || operator
  return {before,expression,after,left:numericText(left),right:numericText(right),operator:sign}
}

export function numericKind(question) {
  if (question?.type!=='text' || question.numeric==='text') return ''
  if (kinds.includes(question.numeric)) return question.numeric
  if (question.manual) return ''
  const parts=arithmeticParts(question.text)
  if (!parts) return ''
  return parts.operator==='÷' ? 'fraction' : parts.left.includes('.') || parts.right.includes('.') ? 'decimal' : 'integer'
}

function rational(value) {
  const text=numericText(value)
  if (text.length>80) return null
  const fraction=/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/u.exec(text)
  if (fraction && BigInt(fraction[2])!==0n) return [BigInt(fraction[1]),BigInt(fraction[2])]
  if (!/^[+-]?(?:\d+|\d*\.\d+)$/u.test(text)) return null
  return [BigInt(text.replace('.','')),10n**BigInt(text.split('.')[1]?.length || 0)]
}
export const isNumericAnswer=value=>Boolean(rational(value))
export function equivalentNumbers(left,right) {
  const a=rational(left), b=rational(right)
  return Boolean(a && b && a[0]*b[1]===b[0]*a[1])
}

export function calculateExercise(parts) {
  const a=rational(parts?.left), b=rational(parts?.right)
  if (!a || !b || (parts.operator==='÷' && b[0]===0n)) return null
  const [left,ld]=a, [right,rd]=b
  let n, d
  switch (parts.operator) {
    case '+': n=left*rd+right*ld;d=ld*rd;break
    case '-': n=left*rd-right*ld;d=ld*rd;break
    case '×': n=left*right;d=ld*rd;break
    case '÷': n=left*rd;d=ld*right;break
    default:return null
  }
  if (d<0n) { n=-n;d=-d }
  let x=n<0n ? -n : n, y=d
  while (y) [x,y]=[y,x%y]
  n/=x;d/=x
  return d===1n ? String(n) : n+'/'+d
}

export function numericAdvanceFor(options,mode) {
  return options?.numericAdvance ?? ['practice','errors','speed'].includes(mode)
}

export function numericPreferences(options={},mode) {
  const practice=['practice','errors'].includes(mode)
  return {
    numericAdvance:practice && typeof options.practiceAdvance==='boolean' ? options.practiceAdvance :
      typeof options.numericAdvance==='boolean' ? options.numericAdvance : null,
    numericDelay:numericDelays.includes(options.numericDelay) ? options.numericDelay : defaultNumericDelay,
    numericKeyboard:options.numericKeyboard==='device' ? 'device' : 'site'
  }
}
