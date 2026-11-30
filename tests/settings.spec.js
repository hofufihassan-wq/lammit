import { expect, test } from '@playwright/test'

test.use({reducedMotion:'reduce'})

test('cycles the three themes and remembers their independent colors',async({page})=>{
  await page.goto('/')
  const theme=page.locator('.theme-button')
  const root=page.locator('html')
  const artwork=page.locator('.dashboard-art img')
  await expect(theme).toContainText('داكن')
  await theme.click()
  await expect(theme).toContainText('بني')
  await expect(theme.locator('svg')).toHaveClass(/lucide-coffee/)
  await expect(root).toHaveCSS('filter','none')
  await expect(root).toHaveCSS('opacity','1')
  await expect(artwork).toHaveCSS('filter','sepia(0.7) hue-rotate(337deg)')
  await theme.click()
  await expect(theme).toContainText('فاتح')
  await expect(root).toHaveCSS('mix-blend-mode','normal')
  await expect(root).toHaveCSS('opacity','1')
  await expect(artwork).toHaveCSS('mix-blend-mode','multiply')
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

  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.reload()
  await expect(theme).toContainText('بني')
  expect(await style('--bg')).not.toBe(brown)
  await theme.click()
  expect(await style('--accent')).toBe('#a12534')
  await theme.click()
  expect(await style('--accent')).toBe('#116644')
})

test('keeps buttons and keyboard focus visible with custom colors close to the background',async({page})=>{
  await page.goto('/')
  const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'})
  for (const [theme,label,color] of [
    ['فاتح','لون الثيم الفاتح','#ffffff'],
    ['داكن','لون الثيم الداكن','#000000']
  ]) {
    await nav.getByRole('button',{name:'الإعدادات'}).click()
    const picker=page.getByLabel(label,{exact:true})
    await picker.fill(color)
    await page.getByRole('button',{name:theme,exact:true}).click()
    await expect(picker).toHaveValue(color)
    await nav.getByRole('button',{name:'مكتباتي'}).click()
    const createLibrary=page.getByRole('button',{name:'إنشاء مكتبة',exact:true})
    await createLibrary.hover()
    await page.keyboard.press('Tab')
    await createLibrary.focus()

    const contrast=await createLibrary.evaluate(button=>{
      const luminance=color=>color.match(/\d+/g).slice(0,3).reduce((total,channel,index)=>{
        const value=Number(channel)/255
        const linear=value<=.04045 ? value/12.92 : ((value+.055)/1.055)**2.4
        return total+linear*[.2126,.7152,.0722][index]
      },0)
      const ratio=(left,right)=>{
        const a=luminance(left), b=luminance(right)
        return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
      }
      const styles=getComputedStyle(button)
      const background=getComputedStyle(document.documentElement).backgroundColor
      return {
        button:ratio(styles.backgroundColor,background),
        label:ratio(styles.color,styles.backgroundColor),
        focus:ratio(styles.outlineColor,background),
        outline:styles.outlineStyle
      }
    })
    expect(contrast.button).toBeGreaterThanOrEqual(3)
    expect(contrast.label).toBeGreaterThanOrEqual(4.5)
    expect(contrast.focus).toBeGreaterThanOrEqual(3)
    expect(contrast.outline).toBe('solid')
    await expect(createLibrary).toHaveCSS('filter','none')
  }
})
