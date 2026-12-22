/**
 * Samostatný test mapy s povolením vloženého obsahu a bez formulářů.
 * node scripts/measure-map.mjs https://www.dybal.it/tomaskonicek/ final
 */
import { chromium, webkit } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const [base = 'http://localhost:4332/tomaskonicek/', label = 'local'] = process.argv.slice(2);
if (!/^[\w-]+$/.test(label)) throw Error('Neplatný název.');
const out='output/bench/'+label+'/map';
await mkdir(out,{recursive:true});
const root=new URL(base);
const rows=[];
for(const [engine,browserType] of Object.entries({ chromium,webkit })) {
  const browser=await browserType.launch();
  const context=await browser.newContext({locale:'cs-CZ',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(12500);
  let permitted=false, beforeConsent=0, outside=0, forbidden=0, networkErrors=0;
  const blocked=new Set();
  await context.route('**/*',route=>{
    const req=route.request(), url=new URL(req.url());
    if(req.method()!=='GET'){
      forbidden++;
      return route.abort();
    }
    if(url.origin===root.origin&&url.pathname.startsWith(root.pathname))return route.continue();
    if(!permitted)beforeConsent++;
    const staticMap = ['maps.gstatic.com','maps.googleapis.com','maps.google.com','mapsresources-pa.googleapis.com','mapsfrontend-pa.googleapis.com','streetviewpixels-pa.googleapis.com','fonts.gstatic.com','fonts.googleapis.com'].includes(url.hostname)
      || (url.hostname==='www.google.com'&&url.pathname.startsWith('/maps/'))
      || /^(mt[0-3]|khms[0-3]|maps)\.google\.(com|cz)$/.test(url.hostname)
      || /^lh[0-9]\.googleusercontent\.com$/.test(url.hostname);
    if(!permitted||!staticMap||/analytics|gtag|logevent|gen_204|\/collect\b/i.test(url.pathname)){
      blocked.add(url.hostname);
      return route.abort('blockedbyclient');
    }
    outside++;
    return route.continue();
  });
  page.on('response',resp=>{
    if(resp.status()>=400)networkErrors++;
  });
  const image=page.locator('#map');
  const menu=page.locator('.sidebar-menu a[href*="/kontakt/"]').first();
  const capture=async (entry,start)=>{
    const row={entry,engine,ok:false};
    try {
      await page.locator('h1:visible').filter({hasText:'Kontakt'}).first().waitFor();
      await image.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      row.link=await page.locator('.tk-map .tk-direct[href*="google.com/maps"]').isVisible();
      if(entry==='direct') {
        if(await image.getAttribute('src'))throw Error('Mapa před povolením');
        permitted=true;
        start=performance.now();
        await page.locator('.tk-map [data-enable]').click();
      }
      await image.waitFor({state:'visible'});
      const frame=page.frameLocator('#map');
      const map=frame.locator('.gm-style').first();
      await map.waitFor({state:'visible'});
      // Zobrazené dlaždice, nikoli jen neprázdný iframe nebo ovládací prvky.
      await map.evaluate(async el=>{
        const stop=Date.now()+9500;
        while(Date.now()<stop) {
          const imgs=Array.from(el.querySelectorAll('img'));
          if(imgs.some(i=>i.naturalWidth>=200&&i.complete&&i.getBoundingClientRect().width>=200&&i.getBoundingClientRect().height>=180))break;
          await new Promise(resolve=>setTimeout(resolve,70));
        }
      });
      row.tiles=await map.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.naturalWidth>=128&&i.complete&&i.getBoundingClientRect().width>=120).length);
      row.canvases=await map.locator('canvas:visible').count();
      row.elapsed=Math.round(performance.now()-start);
      row.ok=row.tiles>=1 && row.elapsed<9500 && row.link && !beforeConsent;
    } catch(e) {row.error=e.name;}
    row.requests=outside;
    row.beforeConsent=beforeConsent;
    row.refusedMethods=forbidden;
    row.networkErrors=networkErrors;
    row.blockedHosts=[...blocked];
    await image.evaluate(e=>e.parentElement.scrollIntoView({block:'center',behavior:'instant'})).catch(()=>{});
    await page.waitForTimeout(500);
    await page.screenshot({path:out+'/'+engine+'-'+entry+'.png'});
    rows.push(row);
    console.log(JSON.stringify(row));
    await writeFile(out+'/summary.json',JSON.stringify(rows,null,2));
  };
  try {
    await page.goto(base+'kontakt/');
    await page.locator('#c-s-bn').click();
    await page.locator('#s-rall-bn').click();
    await page.waitForTimeout(450);
    await capture('direct');
    await page.goto(base+'cookies/');
    // Souhlas s mapou i pro přechody mezi stránkami, v izolovaném profilu.
    await page.locator('[data-cookies]').first().click();
    await page.locator('#s-all-bn').click();
    await page.waitForTimeout(400);
    await page.goto(base);
    await page.locator('#nav-icon3').click();
    await menu.scrollIntoViewIfNeeded();
    await page.waitForTimeout(420);
    let start=performance.now();
    await menu.click({noWaitAfter:true});
    await capture('menu',start);
    await page.locator('.logo_wrapper a').first().click();
    await page.locator('.homepage_hero_area').waitFor();
    start=performance.now();
    await page.goBack();
    await capture('back',start);
  } catch(e){
    console.log(engine,'chyba navigace',e.name);
    await page.screenshot({path:out+'/'+engine+'-error.png'});
  } finally {await browser.close();}
}
if(rows.length!==6||rows.some(r=>!r.ok))process.exitCode=1;

