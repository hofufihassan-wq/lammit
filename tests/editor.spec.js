import { expect, test } from '@playwright/test'

test('math keypad edits at the cursor and suggestions work across screen sizes', async ({ page }) => {
  await page.setViewportSize({ width:320, height:700 })
  await page.goto('/')
  await page.getByRole('navigation').getByRole('button', {name:'مكتباتي',exact:true}).click()
  await page.getByRole('button', {name:'إنشاء مكتبة',exact:true}).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('اسم المكتبة').fill('تجربة محرر الأسئلة')
  await dialog.getByRole('button', {name:'حفظ المكتبة'}).click()
  await page.getByRole('button', {name:'إضافة سؤال',exact:true}).click()
  const prompt = dialog.getByLabel('نص السؤال', {exact:true})
  const suggestion = dialog.getByText('اقتراح شرح حسابي')
  await prompt.fill('ما عاصمة المملكة؟')
  await expect(suggestion).toHaveCount(0)

  await dialog.getByRole('button', {name:'أرقام ورموز'}).click()
  const keypad = dialog.getByRole('group', {name:'الأرقام والرموز الرياضية'})
  await expect(keypad.getByRole('button')).toHaveCount(18)
  await prompt.fill('١١؟')
  await prompt.evaluate(el => el.setSelectionRange(1,1))
  await keypad.getByRole('button', {name:'زائد',exact:true}).click()
  await expect(prompt).toHaveValue('١+١؟')
  await expect(suggestion).toBeVisible()
  const explanation = dialog.getByLabel('شرح الإجابة', {exact:true})
  await expect(explanation).toHaveValue('')
  await dialog.getByRole('button', {name:'استخدم الاقتراح'}).click()
  await expect(explanation).toHaveValue('نجمع ١ و١، فيكون الناتج ٢.')

  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height:900 })
    await expect(keypad).toBeVisible()
    expect(await dialog.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(await dialog.evaluate(el => el.clientWidth))
  }
  await dialog.getByLabel('نوع السؤال').selectOption('text')
  await dialog.getByLabel('الإجابة المقبولة 1').fill('٢')
  await dialog.getByRole('button', {name:'حفظ السؤال',exact:true}).click()
  await expect(page.getByText(/١\+١؟/)).toBeVisible()
})
