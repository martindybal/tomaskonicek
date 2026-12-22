import brands from './data/brands.json'
import quotes from './data/quotes.json'
import {readFileSync} from 'node:fs'
import {renderCatalog} from './catalog'
import articles from './data/clanky.json'
import projects from './data/realizace.json'
import reviews from './data/reviews.json'
import media from './data/media.json'

type Photo = {src:string, width:number,height:number,srcset?:[string,number][]}
const pictures = media as unknown as Record<string,Photo>
const posts: Record<string,(typeof articles)[keyof typeof articles]> = {...articles,...projects}
const base=import.meta.env.BASE_URL.replace(/\/$/,'')
const esc=(x:string)=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const href=(path:string)=> base + path.split('/').map(encodeURIComponent).join('/')

const reviewIndex=new Map(reviews.map(r=>[r.id,r]))
function quote(key:keyof typeof quotes){
 const q=quotes[key]
 const r='review' in q?reviewIndex.get(q.review):q
 if(!r)throw new Error('Neznámá recenze '+key)
 return '<div class="reference_review_content"><p>'+esc(r.text)+'</p><ul><li><h6>'+esc(r.author)+'</h6></li><li><span>'+esc(q.source)+'</span></li><li><img class="star_rate" alt="5 hvězd" data-percent="100" src="/images/icons/star5.svg"></li></ul></div>'
}
function card(key:string) {
 const p=posts[key]
 if(!p)throw new Error('Neznámá karta '+key)
 return '<div class="col-lg-4 col-sm-6 mt-4" data-item="'+key+'"><div class="signle-post"><div class="post-images">'+
 '<a href="'+p.url+'"><img alt="" class="img-with-link'+(p.url.startsWith('/clanky')?' small-img-180':'')+'" src="'+p.image+'"></a>'+
 '<div class="post-category"><a href="'+p.section+'">'+esc(p.category)+'</a></div></div>'+
 '<div class="signle-post-content"><a href="'+p.url+'"><h2>'+esc(p.title)+'</h2></a><p>'+esc(p.summary)+'</p>'+
 '<div class="action-btn"><a href="'+p.url+'">'+esc(p.button)+'</a></div></div></div></div>'
}
function reviewColumn(page:number,col:number) {
 const start=(page-1)*12
 return reviews.slice(start,start+12).map((r,i)=>i%3===col-1?
 '<div class="reference_review_content" data-item="r'+(start+i)+'"><p>'+esc(r.text)+'</p><ul><li><h6>'+esc(r.author)+'</h6></li><li><span>'+esc(r.source)+'</span></li><li><img src="/images/icons/star5.svg" alt=""></li></ul></div>':'').join('')
}
export function localize(html:string,main=false){
 let hero=main
 return html.replace(/<img\b[^>]*>/gi,tag=>{
   const src=tag.match(/\bsrc="([^"]+)"/)?.[1]
   if(!src||!src.startsWith('/'))return tag
   const info=pictures[decodeURIComponent(src)]
   const priority=hero&&info&&info.width>320&&!html.includes('homepage_hero_area')
   if(priority)hero=false
   const attrs:string[]=[]
   if(!tag.includes('loading='))attrs.push(priority?'loading="eager"':'loading="lazy"')
   if(priority&&!tag.includes('fetchpriority='))attrs.push('fetchpriority="high"')
   if(info){
    if(!/\b(width|height)=/.test(tag))attrs.push('data-auto width="'+info.width+'" height="'+info.height+'"')
    if(info.srcset){
     const sizes=tag.includes('img-with-link')||tag.includes('small-img')?'(max-width: 575px) 96vw, (max-width: 991px) 48vw, 430px':'(max-width: 991px) 100vw, 910px'
     attrs.push('sizes="'+sizes+'" srcset="'+info.srcset.map(([url,w])=>href(url)+' '+w+'w').join(', ')+'"')
    }
   }
   return tag.replace('src="'+src+'"','src="'+href(info?.src||decodeURIComponent(src))+'" '+attrs.join(' '))
 }).replace(/(\shref)="(\/[^"]*)"/g,(_,attr,url:string)=>{
   if(url.startsWith('//')||url.startsWith(base+'/'))return attr+'="'+url+'"'
   const [pathname,extra]=url.split(/(?=[?#])(.+)/)
   const asset=/^\/(files|images|bundle)\//.test(pathname)
   const file=decodeURIComponent(pathname)
   const target=asset?href(pictures[file]?.src||file):href(file).replace(/\/?$/,'/')
   return attr+'="'+target+(extra||'')+'"'
 })
}
export function render(file:string) {
 const html=readFileSync('src/content/'+file,'utf8')
 const content=renderCatalog(html)
   .replace(/@@QUOTE:(Q\d+)@@/g,(_,id)=>quote(id))
   .replace(/@@BRAND:(\w+):(\w+)@@/g,(_,key:keyof typeof brands,field:keyof typeof brands.hisense)=>esc(brands[key][field]))
   .replace(/@@POST:([^@]+)@@/g,(_,k)=>card(k))
   .replace(/@@REVIEWS:(\d+):(\d+)@@/g,(_,p,c)=>reviewColumn(Number(p),Number(c)))
 const result=localize(content,file.includes('/'))
 if(file==='header.html')return result.replace(/<img[^>]+(?:post-images-menu|wrapper-menu-img)[^>]*>/g,tag=>tag.replace(' src=', ' data-src=').replace(' srcset=', ' data-srcset='))
 return result
}
