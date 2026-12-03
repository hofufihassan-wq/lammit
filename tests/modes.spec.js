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
  await page.getByRole('textbox',{name:'إجابتك'}).fill('1')
  await page.getByRole('textbox',{name:'إجابتك'}).press('Enter')
  await page.clock.runFor(10200)
  await expect(page.getByRole('region',{name:'تقرير تحدي السرعة'})).toContainText('الدقة 100٪')
})
