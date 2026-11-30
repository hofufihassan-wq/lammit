import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

export default defineConfig({
  base:'./',
  plugins:[vue(),{
    name:'offline-cache',
    apply:'build',
    writeBundle() {
      const output = resolve('dist')
      const files = readdirSync(output,{recursive:true,withFileTypes:true})
        .filter(entry => entry.isFile() && entry.name !== 'sw.js')
        .map(entry => './' + resolve(entry.parentPath,entry.name).slice(output.length + 1)).sort()
      const hash = createHash('sha256')
      files.forEach(file => hash.update(readFileSync(resolve(output,file))))
      const script = readFileSync('src/sw.js','utf8')
      hash.update(script)
      writeFileSync(resolve(output,'sw.js'),script.replace('__CACHE__','ikhtabirni-' + hash.digest('hex').slice(0,12)).replace('__FILES__',JSON.stringify(files)))
    }
  }]
})
