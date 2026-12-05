import {expect,test} from '@playwright/test'

test.use({reducedMotion:'reduce'})

async function custom(page,problems,seconds=0) {
  await page.goto('/')
  await page.getByRole('button',{name:'إنشاء تدريب مخصص',exact:true}).click()
  await page.getByLabel('طريقة الإدخال').selectOption('manual')
  await page.getByLabel('المسائل اليدوية').fill(problems)
  await page.getByRole('button',{name:'معاينة المسائل',exact:true}).click()
  await page.getByRole('button',{name:'بدء التدريب دون حفظ'}).click()
  await page.getByLabel('اسم المتسابق',{exact:true}).fill('سارة')
  if (seconds) {
    await page.getByLabel('مدة الاختبار').selectOption('custom')
    await page.getByLabel('ثواني إضافية').fill(String(seconds))
  }
  await page.getByRole('button',{name:'ابدأ الاختبار'}).click()
}

const input=page=>page.getByRole('textbox',{name:'إجابتك'})
const pad=page=>page.getByRole('group',{name:'لوحة الأرقام',exact:true})
const key=(page,name)=>pad(page).getByRole('button',{name,exact:true}).click()

test('calculator keys advance all valid numbers, including a wrong answer, without approval',async({page})=>{
  await custom(page,['1 - 1','1 × 1','3 × 3','5 × 2','5 × 5','10 × 10','9 - 14','15 ÷ 2','1 ÷ 2','123 + 0'].join('\n'))
  const field=input(page)
  await expect(field).toHaveAttribute('inputmode','none')
  await expect(pad(page).locator('.number-pad-grid button')).toHaveText(['1','2','3','4','5','6','7','8','9','0','⌫'])
  for (const name of ['مسح','اعتماد','التالي','إشارة سالبة','إنهاء الاختبار']) {
    await expect(page.getByRole('button',{name,exact:true})).toHaveCount(0)
  }
  await expect(pad(page).getByRole('progressbar')).toHaveCount(0)
  await page.clock.install()
  const entries=[
    ['0'],['1'],['9'],['1','2'],['2','5'],['1','0','0'],
    null,['7','فاصلة عشرية','5'],['1','شرطة الكسر','2'],null
  ]
  for(const [index,sequence] of entries.entries()) {
    await expect(page.getByText('السؤال '+(index+1)+' من 10',{exact:true})).toBeVisible()
    if (sequence) for(const item of sequence) await key(page,item)
    else await field.pressSequentially(index===6 ? '-5' : '١٢٣')
    await page.clock.runFor(1050)
    if(index<entries.length-1) await expect(field).toHaveValue('')
  }
  await expect(page.getByRole('button',{name:'تسليم الاختبار',exact:true})).toHaveCount(0)
  await expect(page.locator('.score-ring')).toHaveText('90٪')
  for(const value of ['12','25','100','-5','7.5','1/2','١٢٣']) {
    await expect(page.locator('.review-answers').getByText(value,{exact:true}).first()).toBeVisible()
  }
})

test('deletion and incomplete numbers cancel auto advance, and hidden page discards the timer',async({page})=>{
  await custom(page,'1 ÷ 2\n4 × 2\n6 × 2')
  await expect(pad(page)).toBeVisible()
  await page.clock.install()
  await input(page).pressSequentially('-')
  await page.clock.runFor(1200)
  await expect(page.getByText('السؤال 1 من 3',{exact:true})).toBeVisible()
  await key(page,'1')
  await key(page,'شرطة الكسر')
  await page.clock.runFor(1200)
  await expect(page.getByText('السؤال 1 من 3',{exact:true})).toBeVisible()
  await key(page,'2')
  await expect(input(page)).toHaveValue('-1/2')
  await page.clock.runFor(450)
  await key(page,'حذف آخر رقم')
  await page.clock.runFor(1000)
  await expect(input(page)).toHaveValue('-1/')
  await key(page,'2')
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.clock.runFor(1200)
  await page.evaluate(()=>{
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByText('السؤال 1 من 3',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'استخدم لوحة الجهاز'}).click()
  await expect(input(page)).toHaveAttribute('inputmode','text')
  await expect(pad(page)).toBeVisible()
  await input(page).press('Enter')
  await page.clock.runFor(1200)
  await expect(page.getByText('السؤال 2 من 3',{exact:true})).toBeVisible()
})

test('legacy saved attempt resumes with automatic advance and device mode still has digits',async({page})=>{
  await custom(page,'1+1\n3×3')
  await key(page,'2')
  await page.getByRole('button',{name:'خروج',exact:true}).click()
  await page.getByRole('button',{name:'الخروج إلى الرئيسية'}).click()
  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const connection=indexedDB.open('ikhtabirni',1)
    connection.onerror=()=>reject(connection.error)
    connection.onsuccess=()=>{
      const tx=connection.result.transaction('data','readwrite')
      const store=tx.objectStore('data')
      const request=store.get('state')
      request.onsuccess=()=>{
        const saved=request.result
        saved.active.options.practiceAdvance=false
        saved.active.options.numericAdvance=true
        saved.active.options.numericKeyboard='device'
        delete saved.active.questions[0].numeric
        saved.settings.numericAdvance=false
        store.put(saved,'state')
      }
      tx.oncomplete=()=>{connection.result.close();resolve()}
      tx.onerror=()=>reject(tx.error)
    }
  }))
  await page.reload()
  await page.getByRole('button',{name:'استكمال الاختبار'}).click()
  await expect(input(page)).toHaveValue('2')
  await expect(input(page)).toHaveAttribute('inputmode','text')
  await expect(pad(page).locator('.number-pad-grid button')).toHaveCount(11)
  await page.clock.install()
  await key(page,'حذف آخر رقم')
  await key(page,'9')
  await page.clock.runFor(1400)
  await expect(page.getByText('السؤال 2 من 2',{exact:true})).toBeVisible()
})

test('the overall timer keeps running across questions and submits once during numeric auto-advance',async({page})=>{
  await custom(page,'1+1\n2+2\n3+3\n4+4',4)
  await expect(page.getByLabel('الوقت المتبقي للاختبار')).toBeVisible()
  await expect(page.getByLabel('الوقت المتبقي للسؤال')).toHaveCount(0)
  await page.clock.install()
  await key(page,'2')
  await page.clock.runFor(1100)
  await expect(page.getByText('السؤال 2 من 4',{exact:true})).toBeVisible()
  await expect(page.getByLabel('الوقت المتبقي للاختبار')).toHaveText(/0:0[123]/)
  await page.clock.runFor(2350)
  await key(page,'4')
  await page.clock.runFor(1100)
  await expect(page.locator('.score-ring')).toHaveText('50٪')
  await expect(page.locator('.result-question-grid .blank')).toHaveCount(2)
  await page.getByRole('navigation').getByRole('button',{name:'سجل الاختبارات'}).click()
  await expect(page.getByRole('button',{name:/سارة ·/})).toHaveCount(1)
})

test('resumed automatic practice waits for new typing and advances again',async({page})=>{
  await custom(page,'6+6\n9×2')
  await key(page,'1')
  await page.getByRole('button',{name:'خروج',exact:true}).click()
  await page.getByRole('button',{name:'الخروج إلى الرئيسية'}).click()
  await expect(page.getByText('جارٍ حفظ البيانات…',{exact:true})).toHaveCount(0)
  await page.reload()
  await page.getByRole('button',{name:'استكمال الاختبار'}).click()
  await expect(input(page)).toHaveValue('1')
  await page.clock.install()
  await page.clock.runFor(1200)
  await expect(page.getByText('السؤال 1 من 2',{exact:true})).toBeVisible()
  await key(page,'2')
  await page.clock.runFor(1100)
  await expect(page.getByText('السؤال 2 من 2',{exact:true})).toBeVisible()
})
