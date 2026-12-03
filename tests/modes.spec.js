import {expect,test} from '@playwright/test'

test('speed mode uses a total deadline and reports accuracy',async({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  await page.getByLabel('وضع الاختبار').selectOption('speed')
  await page.getByLabel('مدة التحدي بالثواني').fill('10')
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('سلمان')
  await page.getByRole('checkbox',{name:'الرياضيات',exact:true}).check()
  await page.clock.install()
  await page.getByRole('button',{name:'ابدأ الاختبار'}).click()
  await expect(page.getByLabel('الوقت المتبقي للاختبار')).toBeVisible()
  await page.getByRole('group',{name:'لوحة الأرقام',exact:true}).getByRole('button',{name:'1',exact:true}).click()
  await page.clock.runFor(1100)
  await expect(page.getByRole('heading',{name:/1 × 2/})).toBeVisible()
  await page.clock.runFor(10200)
  await expect(page.getByRole('region',{name:'تقرير تحدي السرعة'})).toContainText('الدقة 100٪')
})
