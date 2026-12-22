// Native horizontal scrolling keeps touch gestures available without a carousel runtime.
function slider(el: HTMLElement,signal:AbortSignal){
 const items=Array.from(el.children)
 if(!items.length)return
 const track=document.createElement('div')
 track.className='owl-stage-outer tk-track'
 for(const child of items){
  const cell=document.createElement('div')
  cell.className='owl-item'
  cell.append(child)
  track.append(cell)
 }
 el.append(track)
 el.classList.add('owl-loaded')
 const slide=(dir=1)=>{
  const atEnd=track.scrollLeft+track.clientWidth>=track.scrollWidth-3
  const gap=parseFloat(getComputedStyle(track).columnGap)||0
  const step=(track.firstElementChild as HTMLElement).getBoundingClientRect().width+gap
  track.scrollTo({left:dir>0&&atEnd?0:dir<0&&track.scrollLeft<2?track.scrollWidth:track.scrollLeft+step*dir,
   behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 el.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();slide(e.key==='ArrowLeft'?-1:1)}
 }
 el.onwheel=e=>{if(e.shiftKey&&e.deltaY){e.preventDefault();slide(Math.sign(e.deltaY))}}
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const timer=setInterval(()=>{
   const rect=el.getBoundingClientRect()
   if(!document.hidden&&rect.width&&rect.top<innerHeight&&rect.bottom>0&&!el.matches(':hover,:focus-within,:active'))slide()
  },3000)
  signal.addEventListener('abort',()=>clearInterval(timer))
 }
}
export function initGallery(signal:AbortSignal){
 document.querySelectorAll<HTMLElement>('.owl-carousel').forEach(el=>{if(!el.querySelector('.tk-track'))slider(el,signal)})
 const dialog=document.querySelector<HTMLDialogElement>('#galerie')!
 const pic=dialog.querySelector('img')!
 let sources:string[]=[],index=0,from=0
 function go(n:number){
  index=(n+sources.length)%sources.length
  pic.src=sources[index]
  pic.alt='Fotografie '+(index+1)+' z '+sources.length
 }
 dialog.querySelector<HTMLElement>('[data-close]')!.onclick=()=>dialog.close()
 dialog.querySelector<HTMLElement>('[data-prev]')!.onclick=()=>go(index-1)
 dialog.querySelector<HTMLElement>('[data-forward]')!.onclick=()=>go(index+1)
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 dialog.onkeydown=e=>{if(e.key==='ArrowRight')go(index+1);if(e.key==='ArrowLeft')go(index-1)}
 dialog.ontouchstart=e=>from=e.touches[0].clientX
 dialog.ontouchend=e=>{const dx=from-e.changedTouches[0].clientX;if(Math.abs(dx)>50)go(index+Math.sign(dx))}
 dialog.onclose=()=>pic.removeAttribute('src')
 document.querySelectorAll<HTMLImageElement>('.hisense-thumb-img-yz img').forEach(thumb=>{
  thumb.onclick=()=>{
   const large=document.querySelector<HTMLImageElement>('.hisense-full-img-yz img')
   if(large){large.removeAttribute('srcset');large.src=thumb.src}
  }
 })
 document.querySelectorAll<HTMLElement>('.hisense-full-img-yz > img').forEach(el=>{el.tabIndex=0;el.role='button'})
 document.addEventListener('click',e=>{
  const link=(e.target as Element).closest<HTMLElement>('[data-lightbox],.hisense-full-img-yz > img')
  if(!link)return
  e.preventDefault()
  const group=link.dataset.lightbox
  sources=group?Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-lightbox]')).filter(a=>a.dataset.lightbox===group).map(a=>a.href):[(link as HTMLImageElement).src]
  dialog.classList.toggle('single',sources.length<2)
  go(Math.max(0,sources.indexOf((link as HTMLAnchorElement).href)))
  dialog.showModal()
 },{capture:true,signal})
}

