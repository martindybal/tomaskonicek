// Static pages remain available to crawlers and visitors without JavaScript.
const cache = new Map<string,string>()
const targets = ['#snippet--article','#snippet--realization','#snippet--review1','#snippet--review2','#snippet--review3']
const base = import.meta.env.BASE_URL.replace(/\/$/,'')
export async function initLists(signal:AbortSignal){
 const host=document.querySelector<HTMLElement>('[data-list]')
 if(!host)return
 const url=new URL(location.href), path=host.dataset.list!
 const last=Math.max(1,...Array.from(host.querySelectorAll('.paginator a'),a=>Number(a.textContent)||1))
 const first=Number(host.dataset.page), requested=Number(url.searchParams.get('visualPaginator-page'))
 let current=first,busy=false
 const start=requested>0&&requested<=last&&Number.isInteger(requested)?requested:first
 const end=Math.min(last,Number(url.searchParams.get('docteno'))||start)
 const address=(i:number)=>base+path+(i===1?'/':'/strana/'+i+'/')
 // Sdílená odpověď pro přednačtení i případné klepnutí během přenosu.
 const pending=new Map<string,Promise<string>>()
 function readPage(i:number){
  const key=address(i)
  const saved=cache.get(key)
  if(saved!==undefined)return Promise.resolve(saved)
  const running=pending.get(key)
  if(running)return running
  const request=fetch(key,{signal}).then(async response=>{
   if(!response.ok)throw Error('Stránka není dostupná')
   const text=await response.text()
   cache.set(key,text)
   return text
  }).finally(()=>pending.delete(key))
  pending.set(key,request)
  return request
 }
 function prepareNext(){
  const link=host!.querySelector('[data-next]')
  const connection=(navigator as Navigator & {connection?:{saveData?:boolean,effectiveType?:string}}).connection
  if(!link||current>=last||signal.aborted||!('IntersectionObserver' in window)||
    connection?.saveData||connection?.effectiveType?.endsWith('2g'))return
  const next=current+1
  if(cache.has(address(next)))return
  const disconnect=()=>observer.disconnect()
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return
   disconnect()
   signal.removeEventListener('abort',disconnect)
   // Do DOM vstoupí fotografie až po kliknutí. Při chybě lze požadavek opakovat.
   if(!signal.aborted&&current+1===next)void readPage(next).catch(()=>{})
  },{rootMargin:'0px 0px 480px'})
  signal.addEventListener('abort',disconnect,{once:true})
  observer.observe(link)
 }
 async function load(i:number,replace=false) {
  const text=await readPage(i)
  if(signal.aborted)return
  const template=document.createElement('template')
  template.innerHTML=text
  const part=template.content.querySelector<HTMLElement>('[data-list]')
  if(!part||Number(part.dataset.page)!==i||part.dataset.list!==path)throw Error('Chybí další položky')
  for(const key of targets){
   const old=host!.querySelector(key), batch=part.querySelector(key)
   if(!old||!batch)continue
   if(!replace&&key.startsWith('#snippet--review')&&matchMedia('(max-width:991px)').matches){
    batch.removeAttribute('id')
    old.parentElement!.append(batch)
    continue
   }
   if(replace)old.replaceChildren()
   for(const node of Array.from(batch.children)){
    const id=node.getAttribute('data-item')
    if(id&&!host!.querySelector('[data-item="'+CSS.escape(id)+'"]'))old.append(node)
   }
  }
  for(const key of ['#snippet--discussionButton','.paginator']){
   const old=host!.querySelector(key), next=part.querySelector(key)
   if(old&&next)old.replaceWith(next)
   else if(!next)old?.remove()
  }
  current=i
  host!.dataset.page=String(current)
 }
 try{
  if(start!==first)await load(start,true)
  while(!signal.aborted&&current<end)await load(current+1)
  if(end>first&&history.state?.tkY)scrollTo({top:history.state.tkY,behavior:'instant'})
 }catch{if(!signal.aborted)location.replace(address(start));return}
 prepareNext()
 host.addEventListener('click',async e=>{
  const link=(e.target as Element).closest<HTMLAnchorElement>('[data-next]')
  if(!link||e.ctrlKey||e.metaKey||e.shiftKey)return
  e.preventDefault()
  if(busy||current>=last)return
  busy=true
  link.setAttribute('aria-busy','true')
  try{
   await load(current+1)
   if(signal.aborted)return
   prepareNext()
   const url=new URL(location.href)
   url.searchParams.set('docteno',String(current))
   history.replaceState({...history.state,tkY:scrollY},'',url)
   if(e.detail===0)host!.querySelector<HTMLElement>('[data-next]')?.focus({preventScroll:true})
  }catch{if(!signal.aborted)location.assign(link.href)}
  finally{setTimeout(()=>busy=false,240)}
 },{capture:true,signal})
}

