import {expect,test} from '@playwright/test'

test('an old backup imports an untyped Arabic math prompt and rejects duplicate library IDs',async({page})=>{
  const oldLibrary={id:'legacy-library',name:'مسائل قديمة',questions:[
    {id:'legacy-question',type:'text',text:'كم ناتج ٥ × ٧؟',accepted:['٣٥'],points:1}
  ]}
  const backup={version:1,libraries:[oldLibrary],results:[],settings:{numericKeyboard:'device',numericAdvance:false}}
  const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'})
  const upload=()=>page.getByLabel('استيراد نسخة احتياطية',{exact:true})
  const file=data=>({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  await page.goto('/')
  await nav.getByRole('button',{name:'الإعدادات'}).click()
  await upload().setInputFiles(file({...backup,libraries:[oldLibrary,oldLibrary]}))
  await expect(page.getByText('معرّفات المكتبات أو الأسئلة تالفة.',{exact:true})).toBeVisible()
  await upload().setInputFiles(file(backup))
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:'تأكيد الاستيراد'}).click()
  await nav.getByRole('button',{name:'الرئيسية'}).click()
  await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('حسن')
  await page.getByRole('checkbox',{name:'مسائل قديمة',exact:true}).check()
  await page.getByRole('button',{name:'ابدأ الاختبار'}).click()
  await expect(page.locator('.question-card h2 bdi')).toHaveText('٥ × ٧')
  const keyboard=page.getByRole('group',{name:'لوحة الأرقام',exact:true})
  await keyboard.getByRole('button',{name:'3',exact:true}).click()
  await keyboard.getByRole('button',{name:'5',exact:true}).click()
  await keyboard.getByRole('button',{name:'اعتماد',exact:true}).click()
  await page.getByRole('button',{name:'تسليم الاختبار',exact:true}).click()
  await expect(page.locator('.score-ring')).toHaveText('100٪')
})
