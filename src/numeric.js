export const numericDelays = [500,1000,1500,2000]
export const numericText = value => value.trim().replace(/[\u061c\u200e\u200f\u2066-\u2069]/gu,'')
  .replace(/[٠-٩۰-۹]/gu,digit=>String(digit.charCodeAt(0)&15)).replace(/−/g,'-').replace(/[٫,]/g,'.')

export function numericKind(question) {
  if (question.type!=='text' || question.manual) return ''
  if (['integer','decimal','fraction'].includes(question.numeric)) return question.numeric
  const match=/^(?:ما ناتج\s+)?[+-]?\d+(?:\.\d+)?\s*([+×*÷/−-])\s*[+-]?\d+(?:\.\d+)?\s*[؟?]?$/u.exec(numericText(question.text))
  if (!match) return ''
  return ['÷','/'].includes(match[1]) ? 'fraction' : match[0].includes('.') ? 'decimal' : 'integer'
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
