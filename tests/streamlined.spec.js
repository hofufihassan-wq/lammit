import { devices,expect,test } from '@playwright/test'

test.use({reducedMotion:'reduce'})
const keypad=page=>page.getByRole('group',{name:'لوحة الأرقام',exact:true})
const digit=(page,value)=>keypad(page).getByRole('button',{name:value,exact:true})
const answer=page=>page.getByRole('textbox',{name:'إجابتك'})
async function setup(page,count) {
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('متسابق اختبار')
  await page.getByRole('checkbox',{name:'الرياضيات',exact:true}).check()
  await page.getByRole('radio',{name:'عدد مخصص',exact:true}).check()
  await page.getByLabel('العدد المخصص').fill(String(count))
}
const begin=page=>page.getByRole('button',{name:'ابدأ الاختبار',exact:true}).click()

for (const count of [3,6,10,30,100]) {
  test('results show '+count+' problems in order in a responsive grid',async({page})=>{
    await page.goto('/')
    await setup(page,count)
    await begin(page)
    await page.clock.install()
    await digit(page,'1').click()
    await page.clock.runFor(1100)
    await digit(page,'9').click()
    await page.clock.runFor(1100)
    await page.getByRole('button',{name:'خروج',exact:true}).click()
    const finish=page.getByRole('button',{name:'عرض النتيجة الحالية'})
    page.once('dialog',dialog=>dialog.dismiss())
    await finish.click()
    await expect(finish).toBeVisible()
    page.once('dialog',dialog=>dialog.accept())
    await finish.click()
    const grid=page.locator('.result-question-grid')
    await expect(grid.locator('li')).toHaveCount(count)
    await expect(grid.locator('li').first()).toContainText('1 × 1')
    await expect(grid.locator('li').nth(1)).toContainText('1 × 2')
    await expect(grid.locator('li').nth(1)).toContainText('الصحيحة')
    await expect(grid.locator('.correct svg')).toHaveCount(1)
    await expect(grid.locator('.wrong svg')).toHaveCount(1)
    await expect(grid.locator('.blank')).toHaveCount(count-2)
    for (const width of [390,820,1280]) {
      await page.setViewportSize({width,height:900})
      expect(await grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  })
}

test('the saved overall deadline expires after reloading and retains recorded answers',async({page})=>{
  await page.goto('/')
  await setup(page,3)
  await page.getByLabel('مدة الاختبار').selectOption('custom')
  await page.getByLabel('ثواني إضافية').fill('18')
  await page.clock.install()
  await begin(page)
  await digit(page,'1').click()
  await page.clock.runFor(6100)
  await expect(page.getByText('السؤال 2 من 3',{exact:true})).toBeVisible()
  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.reload()
  await page.getByRole('button',{name:'استكمال الاختبار'}).click()
  await expect(answer(page)).toHaveValue('')
  await expect(page.getByLabel('الوقت المتبقي للاختبار')).toHaveText(/0:(0[5-9]|1[0-2])/)
  await page.clock.runFor(14000)
  await expect(page.locator('.result-question-grid .correct')).toHaveCount(1)
  await expect(page.locator('.result-question-grid .blank')).toHaveCount(2)
})

for (const device of ['iPhone 13','iPad (gen 7)']) {
  test('borderless keypad and auto submit through real tap events on '+device,async({browser,baseURL})=>{
    const context=await browser.newContext({...devices[device],baseURL,reducedMotion:'reduce'})
    try {
      const page=await context.newPage()
      await page.goto('/')
      await setup(page,2)
      await begin(page)
      for (let i=0;i<3;i++) {
        const buttons=keypad(page).locator('.number-pad-grid button')
        await expect(buttons).toHaveText(['1','2','3','4','5','6','7','8','9','0','⌫'])
        const boxes=await buttons.evaluateAll(items=>items.slice(0,3).map(button=>({
          x:button.getBoundingClientRect().x,height:button.getBoundingClientRect().height,border:getComputedStyle(button).borderTopWidth
        })))
        expect(boxes[0].x).toBeLessThan(boxes[1].x)
        expect(boxes[1].x).toBeLessThan(boxes[2].x)
        expect(boxes.every(({height,border})=>height>=44 && border==='0px')).toBe(true)
        await page.getByRole('button',{name:/الثيم الحالي/}).tap()
      }
      await expect(page.getByRole('button',{name:'التالي',exact:true})).toHaveCount(0)
      await expect(page.getByRole('button',{name:'إنهاء الاختبار',exact:true})).toHaveCount(0)
      await digit(page,'1').tap()
      await expect(page.getByText('السؤال 2 من 2',{exact:true})).toBeVisible()
      await digit(page,'2').tap()
      await expect(page.locator('.score-ring')).toHaveText('100٪')
      await expect(page.getByRole('button',{name:'تسليم الاختبار',exact:true})).toHaveCount(0)
    } finally {await context.close()}
  })
}
