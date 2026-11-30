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

function contrast(left,right) {
  const a=luminance(left), b=luminance(right)
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
}

function contrastingShade(color, ink, surfaces, minimum) {
  for (let step=0;step<50;step++) {
    const shade=step===0 ? color : mix(color,ink,step/50)
    if (surfaces.every(surface=>contrast(shade,surface)>=minimum)) return shade
  }
  return ink
}

export function palette(theme,settings) {
  if (theme==='coffee') {
    const shade=settings.coffeeShade/100
    const accent=mix('#805746','#553728',shade)
    const text=mix('#704b39','#4c3125',shade)
    const hero=mix('#f6eadc','#ddc1a6',shade)
    return {
      '--bg':mix('#f5ede4','#ddd0c2',shade),
      '--card':mix('#fffbf6','#f5ebe0',shade),
      '--field':mix('#fffaf4','#e8d8c8',shade),
      '--border':mix('#eedfd1','#c9ad96',shade),
      '--accent':accent,
      '--accent-text':text,
      '--hero':hero,
      '--hero-accent':contrastingShade(text,'#000000',[hero,mix(hero,accent,.17)],4.5)
    }
  }
  const dark=theme==='dark'
  const custom=dark ? settings.darkAccent : settings.lightAccent
  const base=dark ? defaultDark : defaultLight
  if (!isHexColor(custom) || custom===base) return {}
  const card=dark ? '#1c2027' : '#ffffff'
  const field=dark ? '#15181e' : '#f7f8fc'
  const border=dark ? '#2c303a' : '#e1e5ee'
  const hero=dark ? '#17142b' : '#e9e8fe'
  const ink=dark ? '#ffffff' : '#000000'
  const cardSurfaces=[card,field,mix(card,custom,.21),mix(field,custom,.15)]
  const heroSurfaces=[hero,mix(hero,custom,.17)]
  const control=contrastingShade(custom,ink,[border,...cardSurfaces,...heroSurfaces],3)
  return {
    '--accent':custom,
    '--control-accent':control,
    '--accent-text':contrastingShade(custom,ink,cardSurfaces,4.5),
    '--hero-accent':contrastingShade(custom,ink,heroSurfaces,4.5),
    '--primary-ink':contrast(control,'#000000')>contrast(control,'#ffffff') ? '#000000' : '#ffffff'
  }
}
