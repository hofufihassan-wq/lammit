import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import {expect,test} from '@playwright/test'

test('worker updates across releases without reloading a saved quiz',async({page})=>{
  const root=resolve('dist')
  let upgrade=false
  const server=createServer(async(req,res)=>{
    try {
      const {pathname}=new URL(req.url,'http://localhost')
      const allowed=pathname.startsWith('/lammit/')
      const file=pathname.slice('/lammit/'.length) || 'index.html'
      const target=resolve(root,decodeURIComponent(file))
      if (!allowed || !target.startsWith(root+sep)) {res.writeHead(404).end();return}
      let data=await readFile(target)
      const type={html:'text/html',js:'text/javascript',css:'text/css',mp3:'audio/mpeg',svg:'image/svg+xml'}[file.split('.').at(-1)]
      if (type) res.setHeader('Content-Type',type)
      res.setHeader('Cache-Control','no-store')
      if (file==='index.html') data=String(data).replace('<head>','<head><meta name="test-release" content="'+(upgrade?'new':'old')+'">')
      if (file==='sw.js' && !upgrade) data=String(data).replace('ikhtabirni-','ikhtabirni-old-')
      res.end(data)
    } catch {res.writeHead(404).end()}
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  try {
    await page.goto('http://127.0.0.1:'+server.address().port+'/lammit/')
    await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true)
    const release=page.locator('meta[name="test-release"]')
    await expect(release).toHaveAttribute('content','old')
    await page.getByRole('button',{name:'بدء اختبار جديد'}).click()
    await page.getByLabel('اسم المتسابق',{exact:true}).fill('حسن')
    await page.getByRole('checkbox',{name:'الرياضيات',exact:true}).check()
    await page.getByRole('button',{name:'ابدأ الاختبار'}).click()
    await page.getByRole('group',{name:'لوحة الأرقام',exact:true}).getByRole('button',{name:'1',exact:true}).click()
    const field=page.getByRole('textbox',{name:'إجابتك'})
    await expect(field).toHaveValue('1')
    upgrade=true
    await page.evaluate(async()=>{
      const change=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}))
      await (await navigator.serviceWorker.getRegistration()).update()
      await change
    })
    await expect(release).toHaveAttribute('content','old')
    await expect(field).toHaveValue('1')
    await page.getByRole('button',{name:'خروج',exact:true}).click()
    await page.getByRole('button',{name:'الخروج إلى الرئيسية'}).click()
    await page.getByRole('button',{name:'تحميل التحديث'}).click()
    await expect(release).toHaveAttribute('content','new')
    await page.getByRole('button',{name:'استكمال الاختبار'}).click()
    await expect(field).toHaveValue('1')
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
})
