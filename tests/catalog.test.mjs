import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const json = name => JSON.parse(readFileSync('src/data/'+name+'.json', 'utf8'))
const models = json('models')
const pages = json('pages')
const media = json('media')
const available = models.filter(m=>m.available)
const distinct = values => assert.equal(new Set(values).size,values.length,'Duplicitní hodnota')
const path = m => '/klimatizace-modely/' + decodeURIComponent(m.slug)

test('katalog má jednoznačné identifikátory a každému modelu odpovídá samostatný detail',()=>{
  distinct(models.map(m=>m.id))
  distinct(models.map(m=>path(m).toLowerCase()))
  distinct(available.map(m=>m.newest))
  assert.equal(pages.filter(p=>p.file.startsWith('modely/')).length,models.length)
  for(const m of models){
    assert.match(m.id,/^[1-9]\d*$/)
    assert.match(m.slug,/^(?:samsung|sinclair|hisense|daikin)-[A-Za-z0-9+%-]+$/)
    const page = pages.find(p=>p.path===path(m))
    assert.ok(page, path(m))
    const source = readFileSync('src/content/'+page.file, 'utf8')
    for(const slot of ['MOBILE','PHOTO','INFO','SPEC','NAME']) {
      assert.ok(source.includes(`@@${slot}:${m.id}@@`),page.file)
    }
    distinct(m.recommendations)
    assert.ok(!m.recommendations.includes(m.id))
    for (const id of m.recommendations) assert.ok(available.some(x=>x.id===id),m.name+' / '+id)
    if (m.recommendations.length) assert.ok(source.includes(`@@RECOMMEND:${m.id}@@`))
    if (m.highlights.length) {
      assert.equal(m.highlights.length,1+m.recommendations.length)
      for (const line of m.highlights) for (const key of line.split(' ').filter(Boolean)) assert.ok(key in m.specs,key)
    }
    if (m.available) assert.ok(Number.isInteger(m.newest) && m.newest>0, m.name)
    else assert.equal(m.newest, null, m.name)
  }
  for(let n=1;n<=Math.ceil(available.length/12);n++){
    const url = '/klimatizace-modely' + (n===1?'':'/strana/'+n)
    const page = pages.find(p=>p.path===url)
    assert.ok(page, 'Chybí statický výpis ' + url)
    assert.ok(readFileSync('src/content/'+page.file,'utf8').includes(`@@CATALOG:${n}@@`))
  }
})

test('aktuální i přeškrtnuté ceny, přiznané odchylky zdroje, štítky a DPH',()=>{
  const inherited = {127:44969,128:51969,129:58801,142:51969,143:48945,124:54321,131:76945}
  for(const m of models){
    assert.ok(Number.isInteger(m.price) && m.price>0,m.name)
    assert.equal(m.vat,12,'Změna DPH vyžaduje kontrolu společného popisku pod kartami')
    assert.ok(m.before===null || Number.isInteger(m.before) && m.before>m.price,m.name)
    assert.equal(Boolean(m.sale),Boolean(m.before),m.name)
    if (m.comparisonPrice!==null) {
      assert.equal(m.comparisonPrice,inherited[m.id],m.name)
      assert.equal(m.comparisonPrice,m.price+1,'Při změně ceny ověřte a sjednoťte cenu v porovnání')
    }
    for (const tag of m.tags) if (/^\d+\s*let záruka$/.test(tag)) assert.equal(parseInt(tag),parseInt(m.specs.warranty))
  }
})

test('jednotky, typy hodnot a dostupnost všech místních obrázků a listů',()=>{
  for (const m of models){
    const s = m.specs
    assert.match(s.warranty,/^\d+(?: roky)?$/)
    assert.match(s.space,/^(?:\d x )?\d+ m3$/)
    assert.match(s.noise,/^\d+ dB$/)
    assert.ok([70,100,150,200,null].includes(m.room))
    for(const key of ['heatingInput','coolingInput','heatingOutput','coolingOutput']){
      const value = s[key]
      if (!m.available && (value === '- kW' || value === null)) continue
      if (value === null && m.id === '95' && key === 'coolingInput') continue
      assert.match(value,/^\d+(?:,\d+)? kW$/, m.name+' / '+key)
    }
    for(const key of ['heatingClass','coolingClass']) if (s[key]!==null) assert.match(s[key],/^A\+{0,3}$/)
    for(const key of ['indoorSize','outdoorSize']) assert.match(s[key],/^\d+\s*[x×*]\s*\d+\s*[x×*]\s*\d+ mm$/,m.name+' / '+key)
    if (s.heatingMinimum!==null) assert.match(s.heatingMinimum,/^-?\d+ C°$/)
    for(const src of [m.image,m.photo,...m.files.map(f=>f.href)]){
      assert.ok(src.startsWith('/files/product/')&&!src.includes('..'))
      const file = 'public'+(media[src]?.src??src)
      assert.ok(existsSync(file),file)
    }
    if (media[m.image]) {
      assert.equal(m.imageWidth,media[m.image].width)
      assert.equal(m.imageHeight,media[m.image].height)
    }
  }
})
