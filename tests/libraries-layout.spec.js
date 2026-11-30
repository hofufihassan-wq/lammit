import { expect, test } from '@playwright/test'

const nav=page=>page.getByRole('navigation',{name:'التنقل الرئيسي'})
async function open(page,name) {
  await nav(page).getByRole('button',{name:'مكتباتي',exact:true}).click()
  const library=page.locator('.library-card').filter({has:page.getByRole('heading',{name,exact:true})})
  await library.getByRole('button',{name:'إدارة الأسئلة'}).click()
}
test('math folders retain ten questions per table and general knowledge opens as a responsive table',async({page})=>{
  await page.setViewportSize({width:1280,height:800})
  await page.goto('/')
  await open(page,'الرياضيات')
  for (const title of ['جدول الضرب','جدول الجمع','جدول الطرح']) {
    await expect(page.getByRole('button',{name:new RegExp('^'+title)})).toBeVisible()
  }
  await expect(page.locator('.question-row')).toHaveCount(0)
  await page.getByRole('button',{name:/^جدول الضرب/}).click()
  await expect(page.locator('.numbers-grid .math-folder')).toHaveCount(10)
  await page.locator('.numbers-grid').getByRole('button',{name:/^جدول ١\s/}).click()
  await expect(page.locator('.question-row')).toHaveCount(10)
  const columns=()=>page.locator('.math-question-grid').evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length)
  expect(await columns()).toBe(5)
  await page.setViewportSize({width:1050,height:800})
  expect(await columns()).toBe(4)
  await page.setViewportSize({width:390,height:800})
  expect(await columns()).toBe(2)
  await expect(page.locator('.question-row').first()).toContainText('1 × 1')
  await expect(page.locator('.question-row').last()).toContainText('1 × 10')
  await page.locator('.question-row').first().getByRole('button',{name:'نسخ السؤال'}).click()
  await expect(page.locator('.question-row')).toHaveCount(11)
  await page.getByRole('button',{name:'اختبر هذا الجدول'}).click()
  await expect(page.getByText(/11 سؤال متاح/)).toBeVisible()
  await open(page,'الرياضيات')
  await page.getByRole('button',{name:/^جدول الجمع/}).click()
  await page.locator('.numbers-grid').getByRole('button',{name:/^جدول ٢\s/}).click()
  await expect(page.locator('.question-row')).toHaveCount(10)
  await expect(page.locator('.question-row').first()).toContainText('2 + 1')

  await open(page,'معلومات عامة')
  const table=page.getByRole('table')
  await expect(table.locator('.question-row')).toHaveCount(100)
  for (const width of [1280,820,390,320]) {
    await page.setViewportSize({width,height:800})
    await expect(table).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.getByRole("textbox",{name:"بحث في الأسئلة"}).fill("عاصمة")
  await expect.poll(()=>table.locator('.question-row').count()).toBeLessThan(100)
  await expect(page.getByText('المطور حسن')).toBeVisible()
  await expect(page.getByText('تُحفظ بياناتك على هذا الجهاز.')).toHaveCount(0)
})
