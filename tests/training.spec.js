import {expect,test} from '@playwright/test'

test('custom practice previews editable problems and saves them to a library',async({page})=>{
  await page.goto('/')
  await page.getByRole('navigation',{name:'التنقل الرئيسي'}).getByRole('button',{name:'مكتباتي'}).click()
  await page.getByRole('button',{name:'إنشاء تدريب مخصص'}).click()
  await page.getByLabel('طريقة الإدخال').selectOption('manual')
  await page.getByLabel('المسائل اليدوية').fill('2 × 7\n15 ÷ 2')
  await page.getByRole('button',{name:'معاينة المسائل'}).click()
  await expect(page.getByLabel('الناتج 2')).toHaveValue('15/2')
  await page.getByLabel('اسم التدريب').fill('تدريبي')
  await page.getByRole('button',{name:'حفظ في المكتبة'}).click()
  await expect(page.getByRole('heading',{name:'تدريبي'})).toBeVisible()
  await expect(page.getByText(/2 × 7/)).toBeVisible()
})
