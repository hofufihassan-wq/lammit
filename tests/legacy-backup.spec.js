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
  await page.getByRole('textbox',{name:'إجابتك'}).press('Enter')
  await expect(page.locator('.score-ring')).toHaveText('100٪')
})

test('a saved legacy per-question timer resumes with its remaining time',async({page})=>{
  const questions=[
    {id:'a',type:'text',text:'1 + 1',accepted:['2'],points:1},
    {id:'b',type:'text',text:'2 + 2',accepted:['4'],points:1}
  ]
  const library={id:'old',name:'اختبار قديم',questions}
  const active={id:'legacy-run',name:'ليان',title:'اختبار قديم',libraries:[library.id],questions,
    options:{autosave:true,clock:true},pos:0,answers:{},locked:{},marked:[],
    started:Date.now(),deadline:0,seconds:20,questionDeadline:0,questionTime:{a:6000}}
  const backup={version:1,libraries:[library],results:[],settings:{},active}
  await page.goto('/')
  const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'})
  await nav.getByRole('button',{name:'الإعدادات'}).click()
  await page.getByLabel('استيراد نسخة احتياطية').setInputFiles({
    name:'old-timer.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))
  })
  await page.getByRole('button',{name:'تأكيد الاستيراد'}).click()
  await nav.getByRole('button',{name:'الرئيسية'}).click()
  await page.clock.install()
  await page.getByRole('button',{name:'استكمال الاختبار'}).click()
  const timer=page.getByLabel('الوقت المتبقي للسؤال')
  await expect(timer).toHaveText('6 ث')
  await page.clock.runFor(6300)
  await expect(page.getByRole('heading',{name:'2 + 2'})).toBeVisible()
  await page.getByRole('button',{name:'4',exact:true}).click()
  await page.clock.runFor(1100)
  await expect(page.locator('.score-ring')).toHaveText('50٪')
})
