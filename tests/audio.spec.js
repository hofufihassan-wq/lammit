import { expect, test } from '@playwright/test'

async function settings(page) {
  await page.getByRole('navigation',{name:'التنقل الرئيسي'}).getByRole('button',{name:'الإعدادات',exact:true}).click()
  return page.getByRole('region',{name:'إعدادات الصوت'})
}

test('audio levels and switches persist and can be reset', async ({page}) => {
  await page.goto('/')
  const panel = await settings(page)
  const master = panel.getByRole('checkbox',{name:'تشغيل الصوت',exact:true})
  const narration = panel.getByRole('checkbox',{name:'تشغيل الصوت البشري',exact:true})
  const voiceLevel = panel.getByRole('slider',{name:'مستوى الصوت البشري'})
  const effectLevel = panel.getByRole('slider',{name:'مستوى المؤثرات الصوتية'})
  const applause = panel.getByRole('button',{name:'جرّب تصفيق',exact:true})
  await expect(master).not.toBeChecked()
  await expect(applause).toBeDisabled()
  const defaults = {voice:await voiceLevel.inputValue(),effect:await effectLevel.inputValue(),narration:await narration.isChecked()}

  await master.check()
  await narration.setChecked(!defaults.narration)
  await voiceLevel.fill('73')
  await effectLevel.fill('0')
  await expect(applause).toBeDisabled()
  await effectLevel.fill('26')
  await expect(applause).toBeEnabled()
  await expect(voiceLevel).toHaveValue('73')
  await expect(panel.getByRole('radio',{name:'صوت امرأة'})).toHaveCount(0)
  await expect(panel.getByRole('button',{name:'جرّب صوت الرجل'})).toBeEnabled()

  for (const width of [390,820,1280]) {
    await page.setViewportSize({width,height:900})
    await expect(master).toBeVisible()
    await expect(panel.getByRole('button',{name:'استعادة إعدادات الصوت'})).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }

  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.reload()
  await settings(page)
  await expect(master).toBeChecked()
  await expect(narration).toBeChecked({checked:!defaults.narration})
  await expect(voiceLevel).toHaveValue('73')
  await expect(effectLevel).toHaveValue('26')

  await panel.getByRole('button',{name:'استعادة إعدادات الصوت'}).click()
  await expect(master).not.toBeChecked()
  await expect(narration).toBeChecked({checked:defaults.narration})
  await expect(voiceLevel).toHaveValue(defaults.voice)
  await expect(effectLevel).toHaveValue(defaults.effect)
})

test('recorded previews and perfect-score applause play without overlapping', async ({page}) => {
  await page.addInitScript(() => {
    window.clipPlayback = {started:[], maxActive:0, stops:0}
    const active = new Set()
    const { start, stop } = AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this,args)
      active.add(this)
      window.clipPlayback.started.push({state:this.context.state, duration:this.buffer.duration})
      window.clipPlayback.maxActive = Math.max(window.clipPlayback.maxActive,active.size)
      this.addEventListener('ended',() => active.delete(this),{once:true})
      return result
    }
    AudioBufferSourceNode.prototype.stop = function (...args) {
      const result = stop.apply(this,args)
      if (active.delete(this)) window.clipPlayback.stops++
      return result
    }
  })

  await page.goto('/')
  const panel = await settings(page)
  const master = panel.getByRole('checkbox',{name:'تشغيل الصوت',exact:true})
  const applause = panel.getByRole('button',{name:'جرّب تصفيق',exact:true})
  const lightApplause = panel.getByRole('button',{name:'جرّب تصفيق خفيف',exact:true})
  const playback = () => page.evaluate(() => window.clipPlayback)
  await expect(applause).toBeDisabled()
  expect((await playback()).started).toEqual([])
  await master.check()
  await panel.getByRole('checkbox',{name:'صوت الأزرار',exact:true}).uncheck()
  await panel.getByRole('checkbox',{name:'صوت الانتقال',exact:true}).uncheck()
  await panel.getByRole('checkbox',{name:'صوت انتهاء الاختبار',exact:true}).uncheck()
  await panel.getByRole('checkbox',{name:'تشغيل الصوت البشري',exact:true}).uncheck()
  await applause.click()
  await expect.poll(async () => (await playback()).started.length).toBe(1)
  await lightApplause.click()
  await expect.poll(async () => (await playback()).started.length).toBe(2)
  const result = await playback()
  expect(result.started.every(({state,duration}) => state==='running' && duration>0)).toBe(true)
  expect(result.started[0].duration).toBeGreaterThan(result.started[1].duration)
  expect(result.maxActive).toBe(1)
  expect(result.stops).toBeGreaterThanOrEqual(1)

  await page.getByRole('navigation',{name:'التنقل الرئيسي'}).getByRole('button',{name:'الرئيسية',exact:true}).click()
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('مريم')
  await page.getByRole('checkbox',{name:'الرياضيات',exact:true}).check()
  await page.getByRole('radio',{name:'عدد مخصص',exact:true}).check()
  await page.getByLabel('العدد المخصص').fill('1')
  await page.getByRole('button',{name:'ابدأ الاختبار',exact:true}).click()
  await page.getByRole('textbox',{name:'إجابتك'}).fill('1')
  await page.getByRole('button',{name:'إنهاء الاختبار',exact:true}).click()
  await page.getByRole('button',{name:'تسليم الاختبار',exact:true}).click()
  await expect(page.locator('.score-ring')).toHaveText('100٪')
  await expect.poll(async () => (await playback()).started.length).toBe(3)
  expect((await playback()).started[2].duration).toBeCloseTo(result.started[0].duration,4)
  expect((await playback()).maxActive).toBe(1)
  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.reload()
  await page.getByRole('button',{name:/مريم/}).click()
  await expect(page.locator('.score-ring')).toHaveText('100٪')
  expect((await playback()).started).toHaveLength(0)
})

test('score feedback awaits manual grading and emits once on completion', async ({page}) => {
  await page.addInitScript(() => {
    window.resultSounds=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args) {
      window.resultSounds.push(this.buffer.duration)
      return start.apply(this,args)
    }
  })
  await page.goto('/')
  const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'})
  const panel=await settings(page)
  await panel.getByRole('checkbox',{name:'تشغيل الصوت',exact:true}).check()
  await panel.getByRole('checkbox',{name:'صوت الأزرار',exact:true}).uncheck()
  await panel.getByRole('checkbox',{name:'صوت الانتقال',exact:true}).uncheck()
  await panel.getByRole('checkbox',{name:'صوت انتهاء الاختبار',exact:true}).uncheck()
  await panel.getByRole('checkbox',{name:'تشغيل الصوت البشري',exact:true}).uncheck()
  await nav.getByRole('button',{name:'مكتباتي',exact:true}).click()
  await page.getByRole('button',{name:'إنشاء مكتبة',exact:true}).click()
  await page.getByLabel('اسم المكتبة').fill('مكتبة التصحيح')
  await page.getByRole('button',{name:'حفظ المكتبة'}).click()
  await page.getByRole('button',{name:'إضافة جماعية'}).click()
  const modal=page.getByRole('dialog')
  await modal.getByLabel('النص',{exact:true}).fill(JSON.stringify([{type:'text',question:'اكتب رأيك.',manual:true}]))
  await modal.getByRole('button',{name:'معاينة الاستيراد'}).click()
  await modal.getByRole('button',{name:/تأكيد استيراد/}).click()
  await nav.getByRole('button',{name:'الرئيسية',exact:true}).click()
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('حسن')
  await page.getByRole('checkbox',{name:'مكتبة التصحيح',exact:true}).check()
  await page.getByRole('button',{name:'ابدأ الاختبار',exact:true}).click()
  await page.getByRole('textbox',{name:'إجابتك'}).fill('إجابة للتصحيح.')
  await page.getByRole('button',{name:'إنهاء الاختبار',exact:true}).click()
  await page.getByRole('button',{name:'تسليم الاختبار',exact:true}).click()
  await expect(page.getByText('توجد إجابات تنتظر التصحيح اليدوي.')).toBeVisible()
  const starts=()=>page.evaluate(()=>window.resultSounds.length)
  expect(await starts()).toBe(0)
  await page.getByRole('button',{name:'اعتماد كإجابة خاطئة'}).click()
  await expect.poll(starts).toBe(1)
  await expect(page.getByText('أوه! خلنا نجرب من جديد.')).toBeVisible()
  await page.getByRole('button',{name:'اعتماد كإجابة خاطئة'}).click()
  expect(await starts()).toBe(1)
})

test('pre-recorded Arabic previews play offline without browser speech voices',async({page,context})=>{
  await page.addInitScript(()=>{
    const processStart=AudioBufferSourceNode.prototype.start
    window.voicePreviews=[]
    AudioBufferSourceNode.prototype.start=function(...args) {
      window.voicePreviews.push(this.buffer.duration)
      return processStart.apply(this,args)
    }
    Object.defineProperty(window,'speechSynthesis',{value:new EventTarget(),configurable:true})
  })
  await page.goto('/')
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}))
    }
  })
  await context.setOffline(true)
  await page.reload()
  const panel=await settings(page)
  await panel.getByRole('checkbox',{name:'تشغيل الصوت',exact:true}).check()
  await panel.getByRole('button',{name:'جرّب صوت الرجل',exact:true}).click()
  await expect.poll(()=>page.evaluate(()=>window.voicePreviews.length)).toBe(1)
  const effects=['ضغط زر','انتقال','انتهاء الاختبار','تصفيق','تصفيق خفيف','نجاح','مفاجأة']
  for (const [index,effect] of effects.entries()) {
    await panel.getByRole('button',{name:'جرّب '+effect,exact:true}).click()
    await expect.poll(()=>page.evaluate(()=>window.voicePreviews.length)).toBe(index+2)
  }
  await panel.getByLabel('صوت التعليق').selectOption('female')
  await panel.getByRole('button',{name:'جرّب صوت المرأة'}).click()
  await expect.poll(()=>page.evaluate(()=>window.voicePreviews.length)).toBe(effects.length+2)
  const audioRange=await page.evaluate(async()=>{
    const cache=await caches.open((await caches.keys()).find(key=>key.startsWith('ikhtabirni-')))
    const track=(await cache.keys()).find(request=>request.url.endsWith('.mp3'))
    const response=await fetch(track.url,{headers:{Range:'bytes=0-31'}})
    return [response.status,response.headers.get('Content-Type'),(await response.arrayBuffer()).byteLength]
  })
  expect(audioRange).toEqual([206,'audio/mpeg',32])
  const clips=await page.evaluate(()=>window.voicePreviews)
  expect(clips[0]>.6 && clips.every(duration=>duration>0)).toBeTruthy()
})
