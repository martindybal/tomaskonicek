/**
 * node scripts/measure.mjs --name=baseline --repeats=1
 * node scripts/measure.mjs --preview=https://www.dybal.it/tomaskonicek/ --name=final
 * node scripts/measure.mjs --preview=https://www.dybal.it/tomaskonicek/ --name=final --actions
 * node scripts/measure.mjs --preview=https://www.dybal.it/tomaskonicek/ --name=strict --repeats=1 --strict
 * Přidáním --strict se obě strany omezí na vlastní doménu.
 * Nový kontext pro každý běh, ukládají se pouze úhrny bez adres požadavků.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { cpus } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';

const options = Object.fromEntries(process.argv.slice(2).map(x => x.includes('=') ? x.slice(2).split('=') : [x.slice(2),true]));
const {preview, name = 'baseline', strict=false, repeats=5, only, site, resume=false} = options;
if (!/^[\w-]+$/.test(name) || !Number.isInteger(+repeats) || repeats < 1) throw Error('Neplatné parametry.');
const out = 'output/bench/' + name;
await mkdir(out, { recursive: true });
const pages = {
  home: '',
  catalog: 'klimatizace-modely',
  detail: 'klimatizace-modely/hisense-max-comfort-hc35',
  reviews: 'recenze',
  gallery: 'ukazky-realizaci/rekuperace/centralni-rekuperace-brink',
  contact: 'kontakt'
};
const versions = {original: 'https://www.tomaskonicek.cz/', ...(preview && {preview: preview.replace(/\/?$/, '/')})};
const screens = {
  mobile: {width: 390, height: 844},
  desktop: {width: 1440, height: 900}
};
const browser = await chromium.launch();
const result = (resume||options.summarize) ? JSON.parse(await readFile(out+'/stats.json','utf8')) : {
  started: new Date().toISOString(),
  environment: {
    browser: 'Chromium ' + browser.version(), os: process.platform, cpu: cpus()[0]?.model,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, network: 'native',
    consent: false, cache: false, dpr: 1, screens, strict: Boolean(strict),
    versions: Object.fromEntries(Object.entries(versions).map(([v,u])=>[v, new URL(u).origin+new URL(u).pathname]))
  },
  runs: []
};

async function prepare(version, screen) {
  const mobile = screen==='mobile';
  const context = await browser.newContext({viewport:screens[screen], isMobile:mobile, hasTouch:mobile, deviceScaleFactor:1, locale:'cs-CZ', serviceWorkers:'block'});
  const page = await context.newPage();
  const endpoint = new URL(versions[version]).origin;
  const cd = await context.newCDPSession(page);
  await cd.send('Network.enable');
  let blocked=0, failed=0, serverErrors=0;
  const inflight=new Set();
  const allowedOrigin=url=>url.origin===endpoint||(!strict&&['fonts.gstatic.com','fonts.googleapis.com','fonts.cdnfonts.com','cdnjs.cloudflare.com','cdn.jsdelivr.net'].includes(url.hostname));
  const requests = new Map(), stats = {
    total:0, requests:0,
    images:0, fonts:0, scripts:0, other:0,
    imageCount:0, fontCount:0, scriptCount:0, otherCount:0
  };
  const bucket = {Image:'image', Font:'font', Script:'script'};
  await context.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (req.method()!=='GET' || !allowedOrigin(url)) {
      blocked++;
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });
  cd.on('Network.requestWillBeSent',({requestId,request})=>{
    if(/^https?:/.test(request.url)&&allowedOrigin(new URL(request.url)))inflight.add(requestId);
  });
  cd.on('Network.responseReceived', ({requestId, type, response})=>{
    if (!/^https?:/.test(response.url)) return;
    if(response.status >= 400) {
      failed++;
      if(response.status >= 500 || response.status===429) serverErrors++;
    }
    requests.set(requestId,bucket[type] || 'other');
  });
  cd.on('Network.loadingFinished', ({requestId,encodedDataLength:bytes})=>{
    inflight.delete(requestId);
    const kind=requests.get(requestId);
    if(!kind) return;
    stats.total+=bytes;
    stats.requests++;
    stats[kind==='other'?'other':kind+'s']+=bytes;
    stats[kind+'Count']++;
    requests.delete(requestId);
  });
  cd.on('Network.loadingFailed', ({requestId,errorText})=>{
    inflight.delete(requestId);
    if(!/BLOCKED_BY_CLIENT|ABORTED/.test(errorText)) failed++;
    requests.delete(requestId);
  });
  const snapshot = () => ({...stats,blocked,failed,serverErrors,pending:inflight.size});
  await context.addInitScript(()=>{
    const live=window.__metrics={lcp:null, cls:0};
    let start=-Infinity,last=0,score=0;
    new PerformanceObserver(list=>{
      for(const entry of list.getEntries()) live.lcp=Math.round(entry.startTime);
    }).observe({type:'largest-contentful-paint', buffered:true});
    new PerformanceObserver(list=>{
      for(const e of list.getEntries()){
        if(e.hadRecentInput) continue;
        if(e.startTime-start>5000 || e.startTime-last>1000){score=0; start=e.startTime;}
        score+=e.value; last=e.startTime; live.cls=Math.max(live.cls, score);
      }
    }).observe({type:'layout-shift', buffered:true});
  });
  const url = id => versions[version]+pages[id]+(version==='preview' && pages[id]?'/':'');
  return {page,context,snapshot,url};
}

async function settle(page) {
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForLoadState('networkidle',{timeout:3500}).catch(()=>{});
  await page.waitForTimeout(300);
}
async function load(id,version,screen,round) {
  const row = {round,id,version,screen,date:new Date().toISOString(),ok:false};
  const {context,page,snapshot,url}=await prepare(version, screen);
  try {
    const response = await page.goto(url(id), {timeout:30000, waitUntil:'load'});
    row.status=response.status();
    if(!response.ok()) throw Error('HTTP '+row.status);
    if(id==='catalog'&&version==='preview')await page.locator('[data-catalog][data-ready]').waitFor({state:'attached',timeout:8000});
    await settle(page);
    const metrics = await page.evaluate(()=>{
      const nav=performance.getEntriesByType('navigation')[0];
      return {
        ttfb:Math.round(nav.responseStart),
        redirects:nav.redirectCount,
        dns:Math.round(nav.domainLookupEnd-nav.domainLookupStart),
        connection:Math.round(nav.connectEnd-nav.connectStart),
        tls:nav.secureConnectionStart ? Math.round(nav.connectEnd-nav.secureConnectionStart) : 0,
        beforeRequest:Math.round(nav.requestStart),
        responseWait:Math.round(nav.responseStart-nav.requestStart),
        htmlTransfer:Math.round(nav.responseEnd-nav.responseStart),
        protocol:nav.nextHopProtocol,
        fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime) || null,
        lcp:window.__metrics.lcp,cls:+window.__metrics.cls.toFixed(5),
        textLength:document.body.innerText.trim().length
      };
    });
    const headers=response.headers();
    const cacheStatus=(headers['cf-cache-status']||headers['x-cache']||'').match(/(?:MISS|HIT|BYPASS|DYNAMIC|EXPIRED)/g);
    Object.assign(row,metrics,{cacheStatus,initial:snapshot()});
    if (round===1 && !strict) await page.screenshot({path:out+'/'+[version,id,screen].join('-')+'.png'});
    await page.evaluate(async ()=>{
      for(let pos=0, i=0; pos<document.documentElement.scrollHeight && i<120;pos+=innerHeight*.86, i++){
        window.scrollTo({top:pos,behavior:'instant'});
        await new Promise(resolve=>setTimeout(resolve,65));
      }
    });
    await settle(page);
    for(let i=0;snapshot().pending&&i<45;i++)await page.waitForTimeout(100);
    row.full=snapshot();
    row.clsFull=await page.evaluate(()=>+window.__metrics.cls.toFixed(5));
    if(id==='gallery' && round===1 && !strict){
      const open=page.locator('a[data-lightbox]:visible, a[data-gallery]:visible, a[data-zoom]:visible').first();
      if(await open.count()){
        await open.click({timeout:2000}).then(async()=>{
          await page.waitForTimeout(1000);
          await settle(page);
          row.zoom=snapshot();
          row.zoom.visible=await page.locator('.lb-image:visible,dialog img:visible,.lightbox img:visible,[role=dialog] img:visible').evaluateAll(imgs=>imgs.some(i=>i.complete&&i.naturalWidth>0));
        }).catch(()=>{row.zoom={visible:false}});
      }
    }
    row.ok=Boolean(metrics.fcp&&metrics.lcp&&metrics.textLength>200&&!row.full.serverErrors&&!row.full.pending);
  } catch(e) { row.error = e.name; }
  finally {await context.close();}
  return row;
}
async function summarize() {
  const values = ['ttfb','beforeRequest','responseWait','dns','connection','tls','htmlTransfer','redirects','fcp','lcp','cls','clsFull',...['initial','full'].flatMap(stage=>
    ['total','requests','images','fonts','scripts','other','imageCount','fontCount','scriptCount','blocked','failed'].map(k=>stage+'.'+k))];
  const csv=['id,screen,version,ok,errors,metric,minimum,median,maximum'];
  for(const id of Object.keys(pages))for(const screen of Object.keys(screens))for(const version of Object.keys(versions)){
    const all=result.runs.filter(r=>r.id===id&&r.screen===screen&&r.version===version);
    const good=all.filter(r=>r.ok);
    if(!all.length)continue;
    for(const key of values){
      const samples=good.map(r=>key.split('.').reduce((obj,k)=>obj?.[k],r)).filter(Number.isFinite).sort((a,b)=>a-b);
      const n=samples.length, median=n?(samples[Math.floor(n/2)]+samples[Math.floor((n-1)/2)])/2:null;
      csv.push([id,screen,version,good.length,all.length-good.length,key,samples[0],median,samples.at(-1)].join(','));
    }
  }
  await writeFile(out+'/summary.csv',csv.join('\n')+'\n');
}
async function save(row) {
  result.runs.push(row);
  result.finished = new Date().toISOString();
  await writeFile(out+'/stats.json',JSON.stringify(result,null,2));
  await summarize();
  console.log([row.round,row.id,row.version,row.screen,row.ok?'ok':'chyba',row.lcp,row.initial?.total,row.full?.failed].join(' '));
  await sleep(row.ok?350:4000);
}
async function scenarios(version, screen, warm) {
  const {context,page,snapshot,url}=await prepare(version,screen);
  const row = { version, screen, warm, at:new Date().toISOString(), ok:false };
  const path = out+'/'+version+'-'+screen+'-';
  page.setDefaultTimeout(7500);
  page.on('response', r=>{if(r.status()===404)row.missing=(row.missing||0)+1;});
  let clickedAt;
  // Výchozím bodem je událost kliknutí ve stránce. Následující odečet
  // po dvou snímcích dává horní mez času do vykreslení.
  await page.exposeFunction('markClick',t=>{clickedAt=t;});
  await context.addInitScript(()=>{
    window.addEventListener('click',()=>window.markClick(performance.timeOrigin+performance.now()),{capture:true});
  });
  const stamp=async()=>{
    const now=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.timeOrigin+performance.now())))));
    return clickedAt?Math.round(now-clickedAt):null;
  };
  const refuse=async()=>{
    const prefs=page.locator('#c-s-bn:visible,#c-p-bn-secondary:visible,button:visible').filter({hasText:/^Nastavit$/i}).first();
    if(await prefs.count()){
      await prefs.click();
      const reject=page.locator('#s-rall-bn:visible,[data-consent="accept-necessary"]:visible').first();
      await reject.click();
      await page.waitForTimeout(500);
    }
  };
  const openCatalog=async()=>{
    await page.goto(url('catalog'));
    if(version==='preview')await page.locator('[data-catalog][data-ready]').waitFor({state:'attached'});
    await settle(page);
    await refuse();
  };
  const center=el=>el.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
  const signature=()=>page.locator('.pl_product_card_wrapper .product_card h3, #snippet--products .product_card h3').allTextContents();
  try {
    row.stage='catalog';
    await openCatalog();
    const link=page.locator('.product_card_thumb a[href*="hisense-max-comfort-hc35"]:visible').first();
    await center(link);
    if(warm) {
      // Řízené přednačtení výlučně dokumentu. Playwright při směrování vypíná
      // HTTP cache. Proto odpověď držíme v paměti pouze do příštího kliknutí.
      const target = await link.evaluate(a=>a.href);
      if(new URL(target).origin!==new URL(url('detail')).origin)throw Error('Cizí doména');
      const preload=await context.request.get(target,{maxRedirects:0});
      if(!preload.ok())throw Error('Neplatný dokument');
      await page.route(target,async r=>{row.preloaded=true;await r.fulfill({response:preload});},{times:1});
    }
    await page.waitForTimeout(300);
    row.stage='navigation';
    await link.click({noWaitAfter:true});
    await page.locator('h1:visible').filter({hasText:'Hisense Max 35'}).first().waitFor();
    row.title=await stamp();
    await page.waitForFunction(()=>[...document.querySelectorAll('.hisense-full-img-yz img')].some(i=>i.complete&&i.naturalWidth&&i.getBoundingClientRect().width));
    await page.locator('.hisense-full-img-yz img:visible').first().evaluate(i=>i.decode());
    row.image=await stamp();
    if(!warm) {
      row.stage='filter';
      await openCatalog();
      if(screen==='mobile')await page.locator('#showFilters').click();
      const signatureBefore=await signature();
      const filter=page.locator('label[for=ex57]:visible').first();
      await center(filter);
      await filter.click();
      await page.waitForFunction(s=>JSON.stringify([...document.querySelectorAll('.pl_product_card_wrapper .product_card h3, #snippet--products .product_card h3')].map(e=>e.textContent))!==s,JSON.stringify(signatureBefore));
      row.filter=await stamp();
      row.filterAfter=(await signature()).length;
      row.stage='more';
      await page.goto(url('reviews'));await settle(page);await refuse();
      const more=page.locator('.any-show-more:visible').first();
      await center(more);await page.waitForTimeout(300);
      const cards=page.locator('.reference_review_content');
      const before=row.before=await cards.count();
      const old=await cards.evaluateAll(els=>els.filter(e=>{
        const {top,bottom}=e.getBoundingClientRect();return top<innerHeight&&bottom>0;
      }).map(e=>({label:e.textContent.toLowerCase().replace(/\s+/g,' ').trim(),top:e.getBoundingClientRect().top})).at(-1));
      if(screen==='mobile')await page.screenshot({path:path+'before.png'});
      const doc=await page.evaluate(()=>performance.timeOrigin);
      await more.click();
      await page.waitForFunction(n=>document.querySelectorAll('.reference_review_content').length>n,before);
      row.more=await stamp();
      row.after=await cards.count();
      row.sameDocument=doc===await page.evaluate(()=>performance.timeOrigin);
      await page.waitForTimeout(400);
      row.shift=old?await cards.evaluateAll((els,old)=>{
        const target=els.find(e=>e.textContent.toLowerCase().replace(/\s+/g,' ').trim()===old.label);
        return target?Math.round(target.getBoundingClientRect().top-old.top):null;
      },old):null;
      if(screen==='mobile'){
        await page.screenshot({path:path+'after.png'});
        row.stage='menu';
        await page.goto(url('home'));await settle(page);await refuse();
        await page.screenshot({path:path+'home.png'});
        await page.locator('#nav-icon3').click();
        await page.waitForTimeout(600);
        const contactLink=page.locator('.sidebar-menu a[href*="/kontakt"]:visible').first();
        await center(contactLink);await page.waitForTimeout(350);
        await page.screenshot({path:path+'menu.png'});
        await contactLink.click({noWaitAfter:true});
        await page.locator('h1:visible').filter({hasText:'Kontakt'}).first().waitFor();
        row.menuTitle=await stamp();
        await page.waitForFunction(()=>[...document.querySelectorAll('h1')].some(h=>{
          const rect=h.getBoundingClientRect();
          return rect.width>0&&h.textContent.trim()==='Kontakt'
            &&h.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
        }));
        row.menu=await stamp();
        await settle(page);
        await page.screenshot({path:path+'contact.png'});
      }
    }
    row.ok=(!warm||row.preloaded===true)&&row.title>0&&row.image>0;
    row.stage='done';
  }catch(e){row.error=e.name;}
  finally{await context.close();}
  row.network=snapshot();
  return row;
}

try {
  if(options.summarize)await summarize();
  else if(options.actions){
    const rows=[];
    for(const screen of Object.keys(screens)){
      for(const warm of [false,true]){
        for(const v of Object.keys(versions)){
          if(site && v!==site)continue;
          const row=await scenarios(v,screen,warm);
          rows.push(row);
          await writeFile(out+'/actions.json',JSON.stringify(rows,null,2));
          console.log(row);
          await sleep(row.ok?500:2500);
        }
      }
    }
  } else for(let i=1;i<=+repeats;i++){
    for (const id of Object.keys(pages)) {
      if(only && !only.split(',').includes(id)) continue;
      for(const screen of Object.keys(screens)){
        const order=Object.keys(versions);
        if((i+(screen==='mobile'?0:1))%2===0) order.reverse();
        for(const v of order) {
          if(site && v!==site) continue;
          if(resume && result.runs.some(r=>r.id===id&&r.version===v&&r.screen===screen&&r.round===i)) continue;
          await save(await load(id,v,screen,i));
        }
      }
    }
  }
} finally { await browser.close(); }
