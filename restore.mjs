import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const entries=Object.entries(JSON.parse(fs.readFileSync('assets.json','utf8')))
const origin='https://f05851f9.saudivia.pages.dev'
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
async function copy(){
 while(entries.length){
  const [file,hash]=entries.pop()
  if(file.includes('..')||file.includes('\\')||file.startsWith('/'))throw Error(file)
  const local=path.join('pages',file)
  const override=path.join('overrides',file)
  fs.mkdirSync(path.dirname(local),{recursive:true})
  if(fs.existsSync(override)){fs.copyFileSync(override,local);continue}
  if(fs.existsSync(local)){
   if(digest(fs.readFileSync(local))!==hash)throw Error('Local changes: '+local)
   continue
  }
  const r=await fetch(origin+'/'+file.split('/').map(encodeURIComponent).join('/'),{signal:AbortSignal.timeout(60000)})
  const data=Buffer.from(await r.arrayBuffer())
  if(!r.ok||digest(data)!==hash)throw Error('Failed verification: '+file)
  fs.writeFileSync(local,data)
 }
}
await Promise.all(Array.from({length:5},copy))
fs.copyFileSync('_worker.js','pages/_worker.js')
console.log('Verified Pages assets')
