export const themeLabels = { coffee:'بني', light:'فاتح', dark:'داكن', system:'حسب النظام' }
const themeOrder = ['coffee','light','dark']
export const nextTheme = theme => themeOrder[(themeOrder.indexOf(theme)+1)%themeOrder.length]
export const isHexColor = value => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value)
export const defaultDark = '#8b7cf6'
export const defaultLight = '#6366f1'
export const defaultCoffee = 45

function mix(from,to,amount) {
  const components = hex => [1,3,5].map(index=>parseInt(hex.slice(index,index+2),16))
  const end=components(to)
  return '#'+components(from).map((value,i)=>Math.round(value+(end[i]-value)*amount).toString(16).padStart(2,'0')).join('')
}
function luminance(hex) {
  const rgb = [1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255)
    .map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4)
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722
}
export function palette(theme,settings) {
  if (theme==='coffee') {
    const shade=settings.coffeeShade/100
    return {
      '--bg':mix('#f5ede4','#ddd0c2',shade),
      '--card':mix('#fffbf6','#f5ebe0',shade),
      '--field':mix('#fffaf4','#e8d8c8',shade),
      '--border':mix('#eedfd1','#c9ad96',shade),
      '--accent':mix('#805746','#553728',shade),
      '--accent-text':mix('#704b39','#4c3125',shade),
      '--hero':mix('#f6eadc','#ddc1a6',shade)
    }
  }
  const custom=theme==='dark'?settings.darkAccent:settings.lightAccent
  const base=theme==='dark'?defaultDark:defaultLight
  if (!isHexColor(custom) || custom===base) return {}
  const surface=theme==='dark'?'#1c2027':'#ffffff'
  const ink=theme==='dark'?'#ffffff':'#000000'
  const contrast=(left,right)=>{
    const a=luminance(left), b=luminance(right)
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
  }
  let text=custom
  for (let step=1;contrast(text,surface)<4.5 && step<=10;step++) text=mix(custom,ink,step/10)
  return {'--accent':custom,'--accent-text':text,'--hero-accent':text,
    '--primary-ink':contrast(custom,'#000000')>contrast(custom,'#ffffff')?'#000000':'#ffffff'}
}
