import { devices, expect, test } from '@playwright/test'

for (const device of ['iPhone 13','iPad (gen 7)']) {
  test('touch navigation and audio on '+device,async({browser,baseURL})=>{
    const context=await browser.newContext({...devices[device],baseURL})
    try {
      const page=await context.newPage()
      await page.addInitScript(()=>{
        let gesture=''
        document.addEventListener('pointerdown',()=>{gesture='pointerdown'},true)
        document.addEventListener('touchend',()=>{gesture='touchend'},true)
        document.addEventListener('click',()=>{gesture='click'},true)
        Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}})
        const resume=AudioContext.prototype.resume
        const state=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state').get
        let activated=new WeakSet()
        document.addEventListener('visibilitychange',()=>{
          if (document.hidden) activated=new WeakSet()
        })
        Object.defineProperty(AudioContext.prototype,'state',{
          get(){return activated.has(this) ? state.call(this) : 'suspended'}
        })
        const start=AudioBufferSourceNode.prototype.start
        window.audioStarts=0
        AudioBufferSourceNode.prototype.start=function(...args) {
          start.apply(this,args)
          window.audioStarts++
        }
        window.audioGestures=[]
        AudioContext.prototype.resume=function() {
          window.audioGestures.push(gesture)
          if (gesture!=='click' && gesture!=='touchend') return new Promise(()=>{})
          activated.add(this)
          return resume.call(this)
        }
      })
      await page.goto('/')
      const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'})
      await nav.getByRole('button',{name:'الإعدادات',exact:true}).tap()
      await page.getByRole('checkbox',{name:'تشغيل الصوت',exact:true}).check()
      await page.getByRole('button',{name:'جرّب صوت الرجل'}).tap()
      await expect.poll(()=>page.evaluate(()=>window.audioGestures)).toEqual(['click'])
      await expect.poll(()=>page.evaluate(()=>window.audioStarts)).toBe(1)
      await page.evaluate(()=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:true})
        document.dispatchEvent(new Event('visibilitychange'))
        Reflect.deleteProperty(document,'hidden')
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await page.getByRole('button',{name:'جرّب انتقال',exact:true}).tap()
      await expect.poll(()=>page.evaluate(()=>window.audioGestures)).toEqual(['click','touchend'])
      await expect.poll(()=>page.evaluate(()=>window.audioStarts)).toBe(2)
      expect(await page.evaluate(()=>navigator.audioSession.type)).toBe('playback')
      await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
      await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(0)
      await nav.getByRole('button',{name:'مكتباتي'}).evaluate(button=>button.click())
      await expect(page.getByRole('heading',{name:'مكتباتي',exact:true})).toBeVisible()
      await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0)
      const search=page.getByLabel('بحث عن مكتبة')
      await expect.poll(()=>search.evaluate(input=>parseFloat(getComputedStyle(input).fontSize))).toBeGreaterThanOrEqual(16)
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    } finally { await context.close() }
  })
}

test('main navigation fits narrow and split-screen touch viewports',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,isMobile:true,hasTouch:true})
  try {
    const page=await context.newPage()
    for (const [width,height] of [[320,568],[390,844],[844,390],[475,950],[1024,768],[1366,1024]]) {
      await page.setViewportSize({width,height})
      await page.goto('/')
      const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'})
      const libraries=nav.getByRole('button',{name:'مكتباتي'})
      await expect(libraries).toBeVisible()
      expect((await libraries.boundingBox()).height).toBeGreaterThanOrEqual(44)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  } finally { await context.close() }
})
