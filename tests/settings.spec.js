import { expect, test } from '@playwright/test'

test('cycles the three themes, remembers independent colors and plays preview audio',async({page})=>{
  await page.addInitScript(()=>{
    window.previewSounds=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args) {
      window.previewSounds.push(this.buffer.duration)
      return start.apply(this,args)
    }
  })
  await page.goto('/')
  const theme=page.locator('.theme-button')
  await expect(theme).toContainText('داكن')
  await theme.click()
  await expect(theme).toContainText('بني')
  await expect(theme.locator('svg')).toHaveClass(/lucide-coffee/)
  await theme.click()
  await expect(theme).toContainText('فاتح')
  await theme.click()
  await expect(theme).toContainText('داكن')

  await page.getByRole('navigation',{name:'التنقل الرئيسي'}).getByRole('button',{name:'الإعدادات'}).click()
  await page.getByLabel('لون الثيم الداكن',{exact:true}).fill('#116644')
  await page.getByLabel('لون الثيم الفاتح',{exact:true}).fill('#a12534')
  const style=property=>page.locator('html').evaluate((element,property)=>getComputedStyle(element).getPropertyValue(property).trim(),property)
  expect(await style('--accent')).toBe('#116644')
  await page.getByRole('button',{name:'فاتح',exact:true}).click()
  expect(await style('--accent')).toBe('#a12534')
  await page.getByRole('button',{name:'بني',exact:true}).click()
  const brown=await style('--bg')
  await page.getByRole('slider',{name:'درجة اللون البني'}).fill('85')
  expect(await style('--bg')).not.toBe(brown)

  for (const [i,percent] of [100,50,0].entries()) {
    await page.getByRole('button',{name:new RegExp('جرّب صوت '+percent+'٪')}).click()
    await expect.poll(()=>page.evaluate(()=>window.previewSounds.length)).toBe(i+1)
  }
  expect(await page.evaluate(()=>new Set(window.previewSounds).size)).toBe(3)
  await expect(page.getByText('تُحفظ بياناتك على هذا الجهاز.')).toBeVisible()
  await page.reload()
  await expect(theme).toContainText('بني')
  expect(await style('--bg')).not.toBe(brown)
  await theme.click()
  expect(await style('--accent')).toBe('#a12534')
  await theme.click()
  expect(await style('--accent')).toBe('#116644')
})
