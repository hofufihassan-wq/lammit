import { devices, expect, test } from '@playwright/test'

for (const device of ['iPhone 13','iPad (gen 7)']) {
  test('touch navigation and audio on '+device,async({browser,baseURL})=>{
    const context=await browser.newContext({...devices[device],baseURL})
    try {
      const page=await context.newPage()
      await page.addInitScript(()=>{
        let gesture=''
        document.addEventListener('pointerdown',()=>{gesture='pointerdown'},true)
        document.addEventListener('click',()=>{gesture='click'},true)
        const resume=AudioContext.prototype.resume
        const state=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state').get
        const activated=new WeakSet()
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
          if (gesture==='pointerdown') return new Promise(()=>{})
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
