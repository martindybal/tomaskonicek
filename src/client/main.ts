import {initCatalog} from './catalog'
import {initForms} from './forms'
import {initMenu} from './menu'
import {initLists} from './lists'
import {initConsent} from './consent'
import {initGallery} from './gallery'

let active:AbortController
document.addEventListener('astro:before-swap',()=>active?.abort())
document.addEventListener('astro:page-load',async()=>{
 active?.abort()
 active=new AbortController()
 const signal=active.signal
 initMenu(signal)
 initConsent()
 initForms()
 initCatalog()
 initGallery(signal)
 const panels=document.querySelectorAll<HTMLElement>('[data-show-id]')
 function switchPanel(el:HTMLElement){
  for(const entry of panels){
   const on=entry===el
   entry.classList.toggle('active',on)
   entry.classList.toggle('mobile-border-bottom-none',on)
   entry.setAttribute('aria-expanded',String(on))
   const body=document.getElementById(entry.dataset.showId!)
   if(body)body.hidden=!on
  }
 }
 if(panels.length)switchPanel(panels[0])
 panels.forEach(el=>el.onclick=()=>switchPanel(el))
 document.querySelectorAll<HTMLElement>('.accordion-button').forEach(el=>el.onclick=()=>{
  const opening=el.getAttribute('aria-expanded')!=='true'
  el.closest('.accordion')!.querySelectorAll<HTMLElement>('.accordion-button').forEach(btn=>{
   const open=opening&&el===btn
   btn.setAttribute('aria-expanded',String(open))
   btn.classList.toggle('collapsed',!open)
   document.getElementById(btn.getAttribute('aria-controls')!)?.classList.toggle('show',open)
  })
 })
 document.querySelectorAll<HTMLElement>('.a2a_dd,#copy_trigger,#copyLink,[data-share]').forEach(el=>{
  el.tabIndex=0
  el.onkeydown=e=>{if(e.key==='Enter'&&!el.hasAttribute('href'))el.click()}
  el.onclick=async e=>{
   e.preventDefault()
   const value=el.id==='copy_trigger'?document.getElementById('copy')!.innerText:location.href
   if(navigator.share&&el.classList.contains('a2a_dd')){
    try{await navigator.share({title:document.title,url:value})}catch{}
   }else{
    try{
     await navigator.clipboard.writeText(value)
     const label=el.textContent;el.textContent='Zkopírováno'
     setTimeout(()=>el.textContent=label,1500)
    }catch{window.prompt('Zkopírujte adresu',value)}
   }
  }
 })
 document.querySelectorAll<HTMLElement>('a[href$=".pdf"],a[data-lightbox]').forEach(el=>el.setAttribute('data-astro-reload',''))
 document.querySelectorAll<HTMLAnchorElement>('.header_area a,.sidebar-menu a').forEach(el=>{
  if(el.getAttribute('href')?.startsWith('#'))return
  let timer:number
  const warm=()=>{
   if(!('connection' in navigator&& (navigator.connection as {saveData?:boolean}).saveData)&&!document.querySelector('link[rel=prefetch][href="'+el.href+'"]')){
    const link=document.createElement('link')
    link.rel='prefetch';link.as='document';link.href=el.href
    document.head.append(link)
   }
  }
  el.onmouseenter=()=>timer=window.setTimeout(warm,100)
  el.onmouseleave=()=>clearTimeout(timer)
  el.ontouchstart=warm
 })
 await initLists(signal)
 if(!signal.aborted)document.documentElement.dataset.ready='true'
})

