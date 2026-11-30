import { expect, test } from '@playwright/test'

test('quiz progress and review layout stay usable on desktop, tablet and phone', async ({page}) => {
  await page.goto('/')
  const nav = name => page.getByRole('navigation').getByRole('button',{name,exact:true})
  const dialog = page.getByRole('dialog')
  await nav('مكتباتي').click()
  await page.getByRole('button',{name:'إنشاء مكتبة',exact:true}).click()
  await dialog.getByLabel('اسم المكتبة').fill('مكتبة المراجعة')
  await dialog.getByRole('button',{name:'حفظ المكتبة'}).click()
  await page.getByRole('button',{name:'إضافة جماعية'}).click()
  await dialog.getByLabel('النص',{exact:true}).fill(JSON.stringify([1,2,3].map(n => ({
    type:'boolean', question:'السؤال التجريبي '+n, answer:'صح'
  }))))
  await dialog.getByRole('button',{name:'معاينة الاستيراد'}).click()
  await dialog.getByRole('button',{name:/تأكيد استيراد/}).click()

  await nav('الإعدادات').click()
  await page.getByRole('region',{name:'إعدادات الاختبار الافتراضية'}).getByLabel(/علامة المراجعة|مراجعة لاحقًا/).uncheck()
  await nav('الرئيسية').click()
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('لطيفة')
  await page.getByRole('checkbox',{name:'مكتبة المراجعة',exact:true}).check()
  await page.getByRole('button',{name:'ابدأ الاختبار',exact:true}).click()

  const progress = page.getByRole('progressbar',{name:'تقدم الاختبار'})
  await expect(progress).toHaveAttribute('aria-valuenow','0')
  await expect(page.getByRole('button',{name:'مراجعة لاحقًا'})).toHaveCount(0)
  for (const count of [1,2,3]) {
    await page.getByRole('button',{name:/صح$/}).click()
    await expect(progress).toHaveAttribute('aria-valuenow',String(count))
    if (count<3) await page.getByRole('button',{name:'التالي',exact:true}).click()
  }

  await page.getByRole('button',{name:'إنهاء الاختبار',exact:true}).click()
  await expect(page.getByRole('heading',{name:'راجع إجاباتك'})).toBeVisible()
  await expect(page.locator('.confirm-card')).toHaveCount(3)
  await expect(page.locator('.confirm-answer p')).toHaveText(['صح','صح','صح'])
  await expect(page.getByText('الإجابة الصحيحة',{exact:true})).toHaveCount(0)
  await page.getByRole('button',{name:'تسليم الاختبار',exact:true}).click()
  await expect(page.locator('.score-ring')).toHaveText('100٪')
  await expect(page.locator('.confetti i')).toHaveCount(28)
  await expect(page.locator('.review-row')).toHaveCount(3)

  const layout = page.getByRole('group',{name:'طريقة عرض المراجعة'})
  await layout.getByRole('button',{name:'جدول'}).click()
  await expect(layout.getByRole('button',{name:'جدول'})).toHaveAttribute('aria-pressed','true')
  const columns = () => page.locator('.review-cards').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)
  for (const [width, count] of [[1280,3],[768,3],[390,2],[320,1]]) {
    await page.setViewportSize({width,height:900})
    expect(await columns()).toBe(count)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('.confetti')).toBeHidden()
  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.reload()
  await nav('سجل الاختبارات').click()
  await page.getByRole('button',{name:/لطيفة · مكتبة المراجعة/}).click()
  await expect(layout.getByRole('button',{name:'جدول'})).toHaveAttribute('aria-pressed','true')
  await layout.getByRole('button',{name:'قائمة'}).click()
  await expect(layout.getByRole('button',{name:'قائمة'})).toHaveAttribute('aria-pressed','true')
})
