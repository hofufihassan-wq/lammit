import { expect,test } from '@playwright/test'

const nav=page=>page.getByRole('navigation',{name:'التنقل الرئيسي'})
test('math table format, seconds and local contestant cards',async({page})=>{
  await page.goto('/')
  await expect(page.getByRole('button',{name:'المسابقات، الرئيسية'})).toBeVisible()
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('نورة')
  await page.locator('input[type=file]').setInputFiles('public/icon-192.png')
  await page.getByRole('checkbox',{name:'الرياضيات',exact:true}).check()
  await page.getByRole('radio',{name:'جدول الضرب',exact:true}).check()
  await page.getByRole('radio',{name:'جدول ٣',exact:true}).check()
  await page.getByRole('radio',{name:'صح أو خطأ',exact:true}).check()
  await expect(page.getByText('10 سؤال متاح',{exact:true})).toBeVisible()
  await page.getByRole('radio',{name:'عدد مخصص',exact:true}).check()
  await page.getByLabel('العدد المخصص').fill('1')
  await page.getByRole('slider',{name:'الوقت لكل سؤال بالثواني'}).fill('60')
  await expect(page.getByLabel('علامة المراجعة')).toHaveCount(0)
  await page.getByRole('button',{name:'ابدأ الاختبار'}).click()
  await expect(page.getByRole('heading',{name:/3 × 1/})).toBeVisible()
  await expect(page.getByLabel('الوقت المتبقي للسؤال')).toBeVisible()
  await expect(page.locator('.answer')).toHaveCount(2)
  await page.getByRole('button',{name:'إنهاء الاختبار'}).click()
  await page.getByRole('button',{name:'تسليم الاختبار',exact:true}).click()
  await expect(page.getByRole('heading',{name:'نتيجة الاختبار'})).toBeVisible()
  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.reload()
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  const participant=page.getByRole('button',{name:'نورة',exact:true})
  await expect(participant.locator('img')).toBeVisible()
  await participant.click()
  await expect(participant).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('input[type=file]')).toHaveCount(0)
  await nav(page).getByRole('button',{name:'الإعدادات'}).click()
  await expect(page.getByRole('button',{name:'المزامنة',exact:true})).toHaveCount(0)
})

test('Arabic local device voices can be selected and previewed',async({page})=>{
  await page.addInitScript(()=>{
    const devices=[{name:'Maged',lang:'ar-EG',localService:true},{name:'Laila',lang:'ar-SA',localService:true}]
    const synthesis=new EventTarget()
    synthesis.getVoices=()=>devices
    synthesis.speak=clip=>{window.spokenVoice=clip.voice.name; queueMicrotask(()=>clip.onend?.())}
    synthesis.cancel=()=>{}
    Object.defineProperty(window,'speechSynthesis',{value:synthesis,configurable:true})
    window.SpeechSynthesisUtterance=class {constructor(text) { this.text=text }}
  })
  await page.goto('/')
  await nav(page).getByRole('button',{name:'الإعدادات'}).click()
  await page.getByRole('checkbox',{name:'تشغيل الصوت',exact:true}).check()
  await page.getByRole('button',{name:'جرّب صوت امرأة'}).click()
  await expect.poll(()=>page.evaluate(()=>window.spokenVoice)).toBe('Laila')
  await page.getByRole('button',{name:'جرّب صوت رجل'}).click()
  await expect.poll(()=>page.evaluate(()=>window.spokenVoice)).toBe('Maged')
})
