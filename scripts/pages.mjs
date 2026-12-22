import fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import aliases from '../src/data/aliases.json' with {type:'json'}
import pages from '../src/data/pages.json' with {type:'json'}

export async function finish(dir,base){
 const root=fileURLToPath(dir)
 const files=await fs.readdir(root,{recursive:true})
 for(const f of files.filter(x=>x.endsWith('.html'))){
   const file=join(root,f)
   const doc=await fs.readFile(file,'utf8')
   await fs.writeFile(file,doc.replaceAll('<script type="module"', '<script data-cfasync="false" type="module"')
     .replace(/<body[^>]*>/, '$&<!--email_off-->').replace('</body>', '<!--/email_off--></body>'))
 }
 // Na NTFS by přesměrování přepsalo skutečný článek. V CI jsou adresy rozlišeny.
 // Při doplnění lomítka Pages občas vrátí v Location nezakódované bajty UTF-8.
 // WebKit je může přečíst jako Latin-1. Zachytíme jen známé cesty s diakritikou.
 const redirects=new Map(Object.entries(aliases))
 const paths=[...redirects,...pages.map(p=>[p.path,p.path])]
 for(const [path,destination] of paths){
   if(!/[^\x00-\x7f]/.test(path))continue
   const alternate=Buffer.from(path,'utf8').toString('latin1')
   redirects.set(alternate,destination)
 }
 for(const [path,destination] of redirects){
   if(process.platform==='win32'&&path.endsWith(' '))continue
   const folder=join(root,path)
   try{await fs.access(join(folder,'index.html')); continue}catch{}
   await fs.mkdir(folder,{recursive:true})
   const href=base+destination.slice(1).split('/').map(encodeURIComponent).join('/')+'/'
   await fs.writeFile(join(folder,'index.html'),'<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url='+href+'"><title>Přesměrování</title><a href="'+href+'">Pokračovat na stránku</a><script data-cfasync="false">location.replace("'+href+'"+location.search+location.hash)</script></html>')
 }
 const urls=pages.filter(p=>!['/404','/pruvodce-kontakt'].includes(p.path)).map(p=>'<url><loc>https://www.tomaskonicek.cz'+p.url.replaceAll('&','&amp;')+'</loc></url>')
 await fs.writeFile(join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>')
 await fs.writeFile(join(root,'version.txt'),process.env.GITHUB_SHA||'local')
}
