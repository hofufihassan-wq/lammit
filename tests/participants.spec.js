import {expect,test} from '@playwright/test'

test('two contestant profiles can share a name and archive independently',async({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'إدارة المتسابقين'}).click()
  for (let i=0;i<2;i++) {
    await page.getByRole('button',{name:'إضافة متسابق'}).click()
    await page.getByLabel('اسم المتسابق').fill('حسن')
    await page.getByRole('button',{name:'حفظ المتسابق'}).click()
  }
  await expect(page.getByRole('button',{name:'حسن',exact:true})).toHaveCount(2)
  await page.getByRole('button',{name:'أرشفة',exact:true}).click()
  await expect(page.getByRole('button',{name:'حسن',exact:true})).toHaveCount(1)
  await expect(page.getByRole('button',{name:/حسن · مؤرشف/})).toHaveCount(1)
})
