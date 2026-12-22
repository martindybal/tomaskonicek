export function initConsent(){
 const html=document.documentElement
 function byId(id:string){return document.getElementById(id)!}
 const fields=document.querySelectorAll<HTMLInputElement>('.c-tgl')
 let saved=''
 try{saved=localStorage.getItem('tk-consent')||''}catch{}
 function show(mode:string){
  html.classList.toggle('show--consent',mode==='consent')
  html.classList.toggle('show--settings',mode==='settings')
  byId('cm').setAttribute('aria-hidden',String(mode!=='consent'))
  byId('s-cnt').setAttribute('aria-hidden',String(mode!=='settings'))
  if(mode==='settings')byId('s-c-bn').focus({preventScroll:true})
 }
 function enable(el:HTMLElement) {
  const frame=el.querySelector('iframe')!
  if(el.classList.contains('tk-video'))frame.allowFullscreen=true
  frame.src=frame.dataset.external!
  frame.loading='eager'
  el.classList.add('allowed')
 }
 function save(value:string){
  saved=value
  try{localStorage.setItem('tk-consent',value)}catch{}
  show('')
  document.querySelectorAll<HTMLElement>('.tk-embed').forEach(el=>{
   if(value==='all'&&el.classList.contains('tk-map'))enable(el)
   else if(value!=='all'){el.classList.remove('allowed');el.querySelector('iframe')?.removeAttribute('src')}
  })
 }
 fields.forEach(f=>f.checked=f.disabled||saved==='all'||saved.includes(f.value))
 byId('c-p-bn').onclick=byId('s-all-bn').onclick=()=>save('all')
 byId('s-rall-bn').onclick=()=>save('no')
 byId('s-sv-bn').onclick=()=>save(Array.from(fields).filter(f=>f.checked).map(f=>f.value).join(',')||'no')
 byId('c-s-bn').onclick=()=>show('settings')
 byId('s-c-bn').onclick=byId('cs-ov').onclick=()=>show(saved?'':'consent')
 document.querySelectorAll<HTMLElement>('#s-bl .exp').forEach(el=>el.onclick=()=>{
  const active=el.closest('.c-bl')!.classList.toggle('act')
  el.setAttribute('aria-expanded',String(active));el.closest('.c-bl')?.querySelector('.b-acc')?.setAttribute('aria-hidden',String(!active))
 })
 document.querySelectorAll<HTMLElement>('[data-cookies]').forEach(el=>el.onclick=()=>show('settings'))
 document.querySelectorAll<HTMLElement>('[data-enable]').forEach(el=>el.onclick=()=>enable(el.closest<HTMLElement>('.tk-embed')!))
 if(saved==='all')document.querySelectorAll<HTMLElement>('.tk-map').forEach(enable)
 show(saved?'':'consent')
}

