import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {parse} from 'parse5'
import sharp from 'sharp'
import pages from '../src/data/pages.json' with {type:'json'}
import reviews from '../src/data/reviews.json' with {type:'json'}
import projects from '../src/data/realizace.json' with {type:'json'}
import articles from '../src/data/clanky.json' with {type:'json'}

import aliases from '../src/data/aliases.json' with {type:'json'}

const base='/tomaskonicek/'
const files=new Set(readdirSync('dist',{recursive:true}).map(s=>s.replaceAll('\\','/')))
const read=path=>readFileSync('dist/'+path,'utf8')
function* walk(node){
 if(node.tagName)yield [node.tagName,Object.fromEntries(node.attrs.map(a=>[a.name,a.value]))]
 for(const child of node.childNodes||[])yield* walk(child)
 if(node.content)yield* walk(node.content)
}
const html=path=>path==='/404'?'404.html':(path==='/'?'':path.slice(1)+'/')+'index.html'
test('Úvod při sdílení používá fotografii firmy i po změně bannerů',async()=>{
 const tags=Array.from(walk(parse(read('index.html')))).filter(([tag])=>tag==='meta').map(([,attrs])=>attrs)
 const values=key=>tags.filter(a=>(a.property||a.name)===key).map(a=>a.content)
 const file='images/tomas-konicek-sro-firma.jpg'
 const url='https://www.dybal.it'+base+file
 assert.deepEqual(values('og:image'),[url])
 assert.deepEqual(values('twitter:image'),[url])
 const {width,height,format}=await sharp('dist/'+file).metadata()
 assert.deepEqual(values('og:image:type'),['image/'+format])
 assert.deepEqual(values('og:image:width'),[String(width)])
 assert.deepEqual(values('og:image:height'),[String(height)])
})

test('Záznamy, adresy a názvy souborů jsou jednoznačné',()=>{
 assert.equal(new Set(pages.map(p=>p.path.toLowerCase())).size,pages.length)
 assert.equal(new Set(pages.map(p=>p.file.toLowerCase())).size,pages.length)
 assert.equal(new Set(reviews.map(r=>JSON.stringify([r.author,r.source.toLowerCase(),r.text]))).size,reviews.length)
 for(const row of [...Object.values(articles),...Object.values(projects)]){
  assert.ok(row.title&&row.section&&row.url)
  assert.ok(pages.some(p=>p.path===decodeURIComponent(row.url)),row.url)
 }
})
test('Každá stránka má lokální soubory, platné odkazy, žádný ostrý formulář a noindex',()=>{
 const ids=new Map(), anchors=[],errors=new Set()
 for(const page of pages){
  const filename=html(page.path)
  const doc=read(filename)
  assert.ok(doc.includes('noindex')&&doc.includes('class="content"'),filename)
  assert.ok(!/@@[A-Z]+:|googletagmanager\.com|data-sitekey|[?&]do=|name="_token"|recaptcha\/api/.test(doc),filename)
  const here=new Set()
  ids.set(filename,here)
  for(const [tag,a] of walk(parse(doc))){
   if(a.id)here.add(a.id)
   if(tag==='form')assert.ok(a.method==='dialog'&&!a.action,filename)
   if(tag==='iframe')assert.ok(!a.src,filename)
   const targets=[a.src,a.href,a['data-src'],...(a.srcset||a['data-srcset']||'').split(',').map(s=>s.trim().split(' ')[0])].filter(Boolean)
   for(const dest of targets){
    if(/^(tel:|mailto:|sms:|data:)/.test(dest))continue
    if(dest.startsWith('http')){
     if(tag!=='a'&&a.rel!=='canonical'||tag==='a'&&/https?:\/\/(www\.)?tomaskonicek\.cz/.test(dest))errors.add('externí '+dest)
     continue
    }
    const u=new URL(dest,'https://example.org'+base+filename)
    if(!u.pathname.startsWith(base)){errors.add('prefix '+dest);continue}
    const path=decodeURIComponent(u.pathname.slice(base.length))
    const file=path===''||path.endsWith('/')?path+'index.html':path
    if(!files.has(file))errors.add('soubor '+file+' na '+page.path)
    if(u.hash&&file.endsWith('.html'))anchors.push([filename,file,decodeURIComponent(u.hash.slice(1))])
   }
  }
 }
 for(const [source,file,id] of anchors)if(!ids.get(file)?.has(id))errors.add('kotva #'+id+' v '+file+' z '+source)
 for(const [,file] of read('bundle/theme.css').matchAll(/url\((?:['"]?)(assets\/[^"')?#]+)/g))if(!files.has('bundle/'+file))errors.add(file)
 assert.equal(errors.size,0,Array.from(errors).join('\n'))
})


test('Doplnění lomítka na Pages neztratí adresy s českou diakritikou',()=>{
 const paths=[...Object.entries(aliases),...pages.map(p=>[p.path,p.path])]
 for(const [path,target] of paths){
  const variant=Buffer.from(path,'utf8').toString('latin1')
  if(path===variant)continue
  const redirect=read(html(variant))
  const href=base+target.slice(1).split('/').map(encodeURIComponent).join('/')+'/'
  assert.ok(redirect.includes('content="0;url='+href+'"'),path)
  assert.ok(redirect.includes('location.search+location.hash'))
 }
})
