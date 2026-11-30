import { expect, test } from '@playwright/test'

const project='https://syncquiz.supabase.co'
const pubkey='sb_publishable_test_flow'
const nav=(page,name)=>page.getByRole('navigation',{name:'التنقل الرئيسي'}).getByRole('button',{name,exact:true})

async function fakeServer(context,server) {
  await context.route(project+'/**',async route=>{
    const request=route.request()
    const url=new URL(request.url())
    const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'}
    const json=(data,status=200)=>route.fulfill({status,headers:cors,json:data})
    if (request.method()==='OPTIONS') return route.fulfill({status:204,headers:cors})
    if (url.pathname==='/auth/v1/token') return json({
      access_token:'mock-access',refresh_token:'mock-refresh',expires_in:3000,user:{id:'sync-account',email:'teacher@example.com'}
    })
    if (request.headers().authorization!=='Bearer mock-access') return json({},401)
    if (url.pathname==='/rest/v1/ikhtabirni_snapshots') return json(server.record?[server.record]:[])
    if (url.pathname==='/rest/v1/rpc/ikhtabirni_write_snapshot') {
      const {expected_version,new_snapshot}=request.postDataJSON()
      if (expected_version!==(server.record?.version || 0)) return json({},409)
      server.record={version:expected_version+1,snapshot:new_snapshot,updated_at:new Date().toISOString()}
      return json([server.record])
    }
    return json({},404)
  })
}
async function signIn(page) {
  await nav(page,'الإعدادات').click()
  await page.getByLabel('عنوان المشروع').fill(project)
  await page.getByLabel('المفتاح العام').fill(pubkey)
  await page.getByLabel('البريد الإلكتروني').fill('teacher@example.com')
  await page.getByLabel('كلمة المرور').fill('not-an-actual-password')
  await page.getByRole('button',{name:'دخول ومزامنة'}).click()
  await expect(page.getByText('تم التزامن',{exact:true})).toBeVisible()
}

test('synchronizes a roster, test history, questions and a theme between two independent browser profiles',async({browser})=>{
  const server={record:null}
  const a=await browser.newContext(), b=await browser.newContext()
  await fakeServer(a,server)
  await fakeServer(b,server)
  const first=await a.newPage(), second=await b.newPage()
  try {
    await first.goto('/')
    await first.getByRole('button',{name:/الثيم الحالي/}).click()
    await first.getByRole('button',{name:'بدء اختبار جديد'}).click()
    await first.getByLabel('اسم المتسابق',{exact:true}).fill('نورة')
    await first.getByLabel(/الرياضيات/).check()
    await first.getByLabel('عدد الأسئلة',{exact:true}).selectOption('custom')
    await first.getByLabel('العدد المخصص').fill('1')
    await first.getByRole('button',{name:'ابدأ الاختبار'}).click()
    await first.getByLabel('إجابتك').fill('١')
    await first.getByRole('button',{name:'إنهاء الاختبار'}).click()
    await first.getByRole('button',{name:'تسليم الاختبار',exact:true}).click()
    await expect(first.getByRole('heading',{name:'نتيجة الاختبار'})).toBeVisible()
    await signIn(first)

    await second.goto('/')
    await signIn(second)
    await expect(second.locator('html')).toHaveAttribute('data-theme','coffee')
    await nav(second,'سجل الاختبارات').click()
    await expect(second.getByRole('button',{name:/نورة · الرياضيات/})).toBeVisible()
    await second.getByRole('button',{name:/نورة · الرياضيات/}).click()
    await expect(second.locator('.review-row')).toHaveCount(1)
    await expect(second.locator('.review-row')).toContainText('ما ناتج')
    await nav(second,'الرئيسية').click()
    await second.getByRole('button',{name:'بدء اختبار جديد'}).click()
    await second.getByLabel('المتسابقون المحفوظون').selectOption('نورة')
    await expect(second.getByLabel('اسم المتسابق',{exact:true})).toHaveValue('نورة')
    expect(server.record.version).toBe(1)

    server.record.version++
    server.record.snapshot.settings.coffeeShade=68
    await nav(second,'الإعدادات').click()
    await second.getByLabel('لون الثيم الفاتح',{exact:true}).fill('#a32288')
    await expect(second.getByText('يلزم اختيار نسخة',{exact:true})).toBeVisible()
    await second.getByRole('button',{name:'الاحتفاظ بالنسخة السحابية'}).click()
    await second.getByRole('button',{name:'تأكيد استبدال البيانات'}).click()
    await expect(second.getByText('تم التزامن',{exact:true})).toBeVisible()
    await expect(second.getByRole('slider',{name:'درجة اللون البني'})).toHaveValue('68')
    await expect(second.getByLabel('لون الثيم الفاتح',{exact:true})).toHaveValue('#6366f1')
    expect(server.record.version).toBe(2)
  } finally {
    await a.close()
    await b.close()
  }
})
