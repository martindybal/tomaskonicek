let leavingMenu=false
function menu(open:boolean,focus=true){
 const nav=document.querySelector<HTMLElement>('.sidebar-menu')!
 const btn=document.querySelector<HTMLElement>('.hamburger')!
 nav.inert=!open
 nav.classList.toggle('active',open)
 btn.classList.toggle('open',open)
 btn.setAttribute('aria-expanded',String(open))
 document.querySelector('.header_area')?.classList.toggle('bgblack',open)
 document.body.classList.toggle('overflow-hidden',open)
 if(focus)(open?nav.querySelector('a'):btn)?.focus({preventScroll:true})
}
document.addEventListener('astro:before-swap',e=>{
 leavingMenu=!!document.querySelector('.sidebar-menu.active')
 if(leavingMenu){
  const next=e.newDocument
  for(const key of ['.sidebar-menu','.header_area']){
   const old=document.querySelector(key),newEl=next.querySelector(key)
   if(old&&newEl)newEl.replaceWith(next.importNode(old,true))
  }
 }
})
document.addEventListener('astro:after-swap',()=>{
 if(leavingMenu){
  document.querySelector('.sidebar-menu')?.getBoundingClientRect()
  menu(false,false)
 }else if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.querySelector('.content')?.animate([{opacity:.82},{opacity:1}],{duration:135,easing:'ease-out'})
 }
})
export function initMenu(signal:AbortSignal){
 const nav=document.querySelector<HTMLElement>('.sidebar-menu')!
 const btn=document.querySelector<HTMLElement>('.hamburger')!
 btn.onclick=()=>menu(!nav.classList.contains('active'))
 const drops=document.querySelectorAll<HTMLElement>('.dropdown_menu > a')
 function dropdown(active?:HTMLElement){
  for(const el of drops){
   if(el===active)el.parentElement!.classList.remove('dismissed')
   el.setAttribute('aria-expanded',String(el===active))
   el.parentElement?.classList.toggle('expanded',el===active)
  }
 }
 drops.forEach(a=>{
  const prepare=()=>a.parentElement!.querySelectorAll<HTMLImageElement>('img[data-src]').forEach(img=>{
   if(img.dataset.srcset)img.srcset=img.dataset.srcset
   img.src=img.dataset.src!
   delete img.dataset.src
  })
  a.parentElement!.onmouseenter=prepare
  a.onfocus=prepare
  a.onclick=e=>{
   prepare()
   e.preventDefault()
   dropdown(a.getAttribute('aria-expanded')==='true'?undefined:a)
  }
  a.parentElement!.onmouseleave=()=>{a.parentElement!.classList.remove('dismissed');dropdown()}
 })
 nav.querySelectorAll<HTMLElement>('.sidemenu_dropdown > span').forEach(el=>{
  el.onclick=()=>el.setAttribute('aria-expanded',String(el.parentElement!.classList.toggle('open')))
 })
 document.addEventListener('click',e=>{
  if(!(e.target as Element).closest('.dropdown_menu'))dropdown()
  if(nav.classList.contains('active')&&(e.target as Element).closest<HTMLAnchorElement>('.sidebar-menu a')?.href===location.href)menu(false)
 },{signal})
 document.addEventListener('focusin',e=>{if(!(e.target as Element).closest('.dropdown_menu'))dropdown()},{signal})
 document.addEventListener('keydown',e=>{
  const el=e.target as HTMLElement
  if(e.key==='Escape'){
   if(!nav.inert)menu(false)
   const drop=el.closest<HTMLElement>('.dropdown_menu')
   if(drop){dropdown();drop.classList.add('dismissed');drop.querySelector('a')?.focus()}
  }
  if(e.key==='ArrowDown'&&el.matches('.dropdown_menu > a')){
   e.preventDefault();dropdown(el);requestAnimationFrame(()=>el.parentElement!.querySelector<HTMLElement>('.dropdown_menu_content a')?.focus())
  }
  if(e.key==='Tab'&&!nav.inert){
   const nodes=Array.from(nav.querySelectorAll<HTMLElement>('a,[tabindex="0"]')).filter(a=>a.offsetWidth)
   const last=nodes.at(-1)
   if(el===last&&!e.shiftKey){e.preventDefault();btn.focus()}
   if(el===btn&&e.shiftKey){e.preventDefault();last?.focus()}
   if(el===btn&&!e.shiftKey){e.preventDefault();nodes[0]?.focus()}
  }
  if([' ','Enter'].includes(e.key)&&el.matches('.hamburger,.sidemenu_dropdown > span,[data-show-id],.hisense-full-img-yz img')){e.preventDefault();el.click()}
 },{signal})
 matchMedia('(min-width:992px)').addEventListener('change',()=>menu(false,false),{signal})
}

