import { grid, local, maxPrice, offer, pageSize, pagination, stepSize, type Model } from '../catalog'

const route = import.meta.env.BASE_URL.replace(/\/$/,'') + '/klimatizace-modely/'
const pageKey = 'paginatorKlimatizace-page'
const categories: Record<string,string> = {
  '1':'vyrobce', '2':'prostor', '9':'trida_chlazeni', '35':'trida_topeni', '36':'multisplit'
}
type Selection = {
  filters: Record<string, string[]>
  min: number
  max: number
  sort: number
  page: number
  extra: number
}
function bounded(value: string | null | undefined, min: number, max: number, fallback: number) {
  return value && Number.isFinite(+value) ? Math.min(max,Math.max(min, Math.floor(+value))) : fallback
}
function selection(): Selection {
  const params = new URLSearchParams(location.search)
  const [low,high] = (params.get('cena') ?? '').split('|')
  const min = bounded(low,0,maxPrice,0)
  const page = location.pathname.match(/\/strana\/(\d+)\/?$/)?.[1]
  return {
    filters: Object.fromEntries(Object.values(categories).map(name=>[name, params.get(name)?.split(',').filter(Boolean) ?? []])),
    min,
    max: bounded(high,min,maxPrice,maxPrice),
    sort: bounded(params.get('filterOrderId'),1,4,1),
    page: bounded(params.get(pageKey) || page,1,Math.ceil(offer.length/pageSize),1),
    extra: bounded(params.get('navic'),0,offer.length,0)
  }
}
function address(state: Selection) {
  const query = new URLSearchParams()
  for (const [name, ids] of Object.entries(state.filters)) if (ids.length) query.set(name, ids.join(','))
  if (state.min > 0 || state.max < maxPrice) query.set('cena', state.min.toFixed(2) + '|' + state.max.toFixed(2))
  if (state.sort !== 1) query.set('filterOrderId', String(state.sort))
  if (state.page > 1) query.set(pageKey, String(state.page))
  if (state.extra) query.set('navic', String(state.extra))
  return route + (query.size ? '?' + query.toString() : '')
}

const makers: Record<string,string> = { hisense:'57', samsung:'48', sinclair:'82', daikin:'27' }
const rooms: Record<number,string> = { 70:'3', 100:'52', 150:'4', 200:'34' }
const cooling: Record<string,string> = { 'A+++':'26', 'A++':'25', 'A+':'22' }
const heating: Record<string,string> = { 'A+++':'56', 'A++':'50', 'A+':'49', A:'60' }
const splits: Record<string,string> = { '2':'53','3':'54','4':'55','5':'59' }

function matches(m: Model, state: Selection) {
  const {min, max, filters: f} = state
  const match = (key: string, value?: string) => !f[key].length || (value && f[key].includes(value))
  // Zdroj má v nabídce také model nad maximem ovladače. Výchozí stav
  // proto neomezuje katalog cenou. Skupina prostoru je uložena zvlášť.
  const price = (min === 0 && max === maxPrice) || (min <= m.price && m.price <= max)
  const split = m.specs.space.match(/^(\d) x /)
  return price && match('vyrobce', makers[m.slug.split('-')[0]]) &&
    match('prostor', rooms[m.room ?? 0]) &&
    match('trida_chlazeni', cooling[m.specs.coolingClass]) &&
    match('trida_topeni', heating[m.specs.heatingClass ?? '']) &&
    match('multisplit', split ? splits[split[1]] : undefined)
}
function query(state: Selection) {
  const items = offer.filter(m => matches(m,state))
  switch (state.sort) {
    case 2: return items.sort((a,b) => a.price - b.price)
    case 3: return items.sort((a,b) => b.price - a.price)
    case 4: return items.sort((a,b) => (a.newest ?? Infinity) - (b.newest ?? Infinity))
    default: return items
  }
}

// Dvě madla v původním rozsahu. Stejnou logiku používá ukazatel, dotyk i klávesnice.
function priceSlider(signal: AbortSignal, change: (min: number,max: number)=>void) {
  const host = document.querySelector<HTMLElement>('#slider')!
  const outputs = ['left','right'].map(k => document.querySelector<HTMLOutputElement>('#slider-'+k+'-end')!)
  host.className = 'noUi-target noUi-ltr noUi-horizontal noUi-txt-dir-ltr'
  host.style.touchAction = 'none'
  host.innerHTML = `<div class="noUi-base"><div class="noUi-connects"><div class="noUi-connect"></div></div>
    ${['lower','upper'].map((side,i)=>`<div class="noUi-origin">
      <div class="noUi-handle noUi-handle-${side}" data-handle="${i}" tabindex="0" role="slider" aria-label="Cena ${i?'do':'od'} včetně montáže" aria-orientation="horizontal">
        <div class="noUi-touch-area"></div></div>
      </div>`).join('')}</div>`
  const handles = Array.from(host.querySelectorAll<HTMLElement>('.noUi-handle'))
  const range = host.querySelector<HTMLElement>('.noUi-connect')!
  let values = [0,maxPrice]
  function update(min: number, max: number) {
    values = [min,max]
    range.style.transform = `translateX(${min*100/maxPrice}%) scaleX(${(max-min)/maxPrice})`
    handles.forEach((h,i) => {
      outputs[i].value = values[i].toFixed(2)
      h.parentElement!.style.transform = `translateX(${values[i]*100/maxPrice-100}%)`
      h.parentElement!.style.zIndex = values[i] === maxPrice ? (i ? '4' : '5') : (i ? '5' : '4')
      h.setAttribute('aria-valuenow',String(values[i]))
      h.setAttribute('aria-valuetext',`${values[i]} Kč`)
      h.setAttribute('aria-valuemin',String(i ? min : 0))
      h.setAttribute('aria-valuemax',String(i ? maxPrice : max))
    })
  }
  function move(i: number, value: number) {
    const v = Math.max(0, Math.min(maxPrice, Math.round(value/100)*100))
    if (i===0) update(Math.min(values[1],v),values[1])
    else update(values[0],Math.max(values[0],v))
  }
  handles.forEach((h,i) => h.addEventListener('keydown', e => {
    const delta: Record<string, number> = {ArrowLeft:-100,ArrowDown:-100,ArrowUp:100,ArrowRight:100,PageDown:-1000,PageUp:1000,Home:-maxPrice,End:maxPrice}
    if (!(e.key in delta)) return
    e.preventDefault()
    move(i, values[i] + delta[e.key])
    change(values[0],values[1])
  },{signal}))
  let drag: {id:number,index:number,offset:number} | undefined
  function amount(x: number) {
    const rect = host.getBoundingClientRect()
    return (x - rect.left) / rect.width * maxPrice
  }
  host.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag) return
    const handle = (e.target as Element).closest<HTMLElement>('[data-handle]')
    const at = amount(e.clientX)
    const index = handle ? Number(handle.dataset.handle) : Number(Math.abs(at-values[1]) < Math.abs(at-values[0]))
    drag = {id:e.pointerId,index,offset:handle ? at - values[index] : 0}
    host.setPointerCapture(e.pointerId)
    handles[index].focus({preventScroll:true})
    if (!handle) move(index,at)
  },{signal})
  host.addEventListener('pointermove', e=> {
    if (drag?.id === e.pointerId) move(drag.index, amount(e.clientX)-drag.offset)
  },{signal})
  host.addEventListener('lostpointercapture', e=>{
    if (drag?.id !== e.pointerId) return
    drag = undefined
    change(values[0],values[1])
  },{signal})
  return update
}

export function setupListing(host: HTMLElement, signal: AbortSignal) {
  const end = host.querySelector<HTMLElement>('[data-catalog-end]')!
  const checks = Array.from(document.querySelectorAll<HTMLInputElement>('#js-filters .productFilters'))
  const tags = document.querySelector<HTMLElement>('.pl_filter_content')!
  const reset = document.querySelector<HTMLElement>('.pl_category_item_link')!
  const filterBox = document.querySelector<HTMLElement>('#filter-container')!
  const openButton = document.querySelector<HTMLElement>('#showFilters')!
  const moreText = document.querySelector<HTMLElement>('#airMoreText')!
  const toggle = document.querySelector<HTMLElement>('#airToggleText')!
  const orderButtons = document.querySelectorAll<HTMLAnchorElement>('[data-order]')
  const family = history.state?.catalogId ?? Date.now()
  const status = document.createElement('span')
  status.className = 'visually-hidden'
  status.setAttribute('role','status')
  host.after(status)
  let state = selection()
  const setPrices = priceSlider(signal, (min,max)=>{
    if (min===state.min && max===state.max) return
    state.min = min
    state.max = max
    refresh()
  })
  let mobile = false
  let beforeOpen = 0
  function filters(visible:boolean) {
    if (visible === mobile) return
    mobile = visible
    if (visible) beforeOpen = scrollY
    filterBox.classList.toggle('d-none', !visible)
    document.querySelectorAll<HTMLElement>('[data-attribute="klimatizace-vypis"],footer.footer-area').forEach(el => {
      el.style.display = visible ? 'none' : ''
    })
    openButton.setAttribute('aria-expanded', String(visible))
    const button = visible ? document.querySelector<HTMLElement>('#filter-close')! : openButton
    button.focus({preventScroll:true})
    window.scrollTo({top:visible ? 0 : beforeOpen,behavior:'instant'})
  }
  matchMedia('(min-width:992px)').addEventListener('change', e => { if (e.matches) filters(false) },{signal})
  function values() {
    const selected: Array<[string,string]> = []
    for (const input of checks) {
      const key = categories[input.dataset.parameterId!]
      input.checked = !!state.filters[key]?.includes(input.dataset.id!)
      if (input.checked) selected.push([input.id, input.labels?.[0]?.textContent?.trim() ?? ''])
    }
    setPrices(state.min,state.max)
    if (state.min || state.max !== maxPrice) selected.push(['price',`${state.min} – ${state.max} Kč`])
    tags.classList.toggle('margin_bottom_20', !!selected.length)
    tags.replaceChildren()
    if (selected.length) {
      tags.innerHTML = '<h5>Filtrovat:</h5><div class="filter-flex-item-container"></div>'
      for (const [id,label] of selected) {
        const node = document.createElement('div')
        node.className = 'filter-flex-item'
        const link = document.createElement('a')
        link.href = route
        link.dataset.clear = id
        link.className = 'fas fa-times'
        link.setAttribute('aria-label','Zrušit filtr '+label)
        node.append(label+' ',link)
        tags.lastElementChild!.append(node)
      }
    }
    reset.innerHTML = selected.length ? `<a id="js-filters-clear" class="cancel" href="${route}">Zrušit všechny filtry</a>` : ''
    orderButtons.forEach(a => {
      a.parentElement!.classList.toggle('active', Number(a.dataset.order) === state.sort)
      a.href = address({...state,sort:Number(a.dataset.order),page:1,extra:0})
    })
  }
  function show(append = false) {
    const items = query(state)
    state.page = Math.max(1,Math.min(state.page, Math.ceil(items.length/pageSize)))
    const start = (state.page-1)*pageSize
    const stop = Math.min(start+pageSize+state.extra, items.length)
    const current = Array.from(host.querySelectorAll<HTMLElement>('.product_card'))
    const keep = append ? current.length : 0
    const visible = items.slice(start+keep,stop)
    if (!append && (visible.length !== current.length || visible.some((m,i)=>m.id !== current[i].dataset.product))) {
      host.replaceChildren(end)
    }
    if (append || !host.querySelector('.product_card')) end.insertAdjacentHTML('beforebegin',local(grid(visible)))
    end.innerHTML = items.length ? local(pagination(items.length, state.page, stop < items.length))
      : `<div class="card_vat_include"><p>Vybraným filtrům neodpovídá žádná klimatizace.</p><a class="cancel" data-reset href="${route}">Zrušit všechny filtry</a></div>`
    end.querySelectorAll<HTMLAnchorElement>('[data-catalog-page]').forEach(a => {
      a.href = address({...state,page:Number(a.dataset.catalogPage),extra:0})
    })
    const more = end.querySelector<HTMLAnchorElement>('[data-catalog-more]')
    if (more) more.href = address({...state,extra:state.extra+stepSize})
    host.dataset.catalog = String(state.page)
    status.textContent = `Zobrazeno ${stop-start} z ${items.length} klimatizací.`
    if (!append) values()
  }
  function remember() {
    history.replaceState({...history.state, catalogId:family, catalogY:mobile ? beforeOpen : scrollY},'')
  }
  function update(add = false) {
    const url = address(state)
    if (url !== location.pathname + location.search) {
      remember()
      history.pushState({...history.state},'',url)
    }
    show(add)
    remember()
  }
  function refresh(page=1) {
    state.page = page
    state.extra = 0
    update()
  }
  function restore() {
    state = selection()
    show()
    const y = history.state?.catalogY
    if (typeof y === 'number' && !location.hash) window.scrollTo({top:y,behavior:'instant'})
    remember()
    host.dataset.ready = 'true'
  }

  window.addEventListener('popstate', e=>{
    if (e.state?.catalogId !== family) return
    e.stopImmediatePropagation()
    filters(false)
    restore()
  }, {capture:true,signal})
  window.addEventListener('pagehide', remember, {signal})
  document.addEventListener('astro:before-preparation', e => {
    if ((e as Event & {navigationType:string}).navigationType !== 'traverse') remember()
  }, {signal})
  document.querySelector('#js-filters')!.addEventListener('change', ()=>{
    for (const key of Object.keys(state.filters)) state.filters[key] = []
    for (const input of checks) if (input.checked) state.filters[categories[input.dataset.parameterId!]].push(input.dataset.id!)
    refresh()
  },{signal})
  document.addEventListener('keydown',e=>{
    if (e.key === 'Escape') filters(false)
    if (!['Enter',' '].includes(e.key)) return
    const target = e.target as HTMLElement
    if (!target.matches('#showFilters,#filter-close,#airToggleText')) return
    e.preventDefault()
    target.click()
  }, {signal})
  let last = -Infinity
  document.addEventListener('click',e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
    const link = (e.target as Element).closest<HTMLElement>(
      '[data-order], [data-clear], [data-reset], [data-catalog-page], [data-catalog-more], #filter-close, #showFilters, #airToggleText, #js-filters-clear, .filter-mobile-button a'
    )
    if (!link) return
    e.preventDefault()
    const d = link.dataset
    if (link === toggle) {
      const open = moreText.classList.toggle('show')
      toggle.classList.toggle('open',open)
      toggle.textContent = open ? 'Zobrazit méně' : 'Zobrazit více'
      toggle.setAttribute('aria-expanded',String(open))
      if (!open) scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    } else if (link === openButton) filters(true)
    else if (link.matches('#filter-close,.filter-mobile-button-red')) filters(false)
    else if (d.clear && d.clear !== 'price') document.getElementById(d.clear)?.click()
    else if (d.order) {
      state.sort = Number(d.order)
      refresh()
    } else if (d.catalogPage) {
      refresh(Number(d.catalogPage))
      orderButtons[0].closest('.pl_product_category_button')!.scrollIntoView({block:'start'})
      remember()
    } else if ('catalogMore' in d) {
      const now = performance.now()
      if (now-last < 300) return
      last = now
      const y = scrollY
      const oldCount = host.querySelectorAll('.product_card').length
      state.extra += stepSize
      update(true)
      if (scrollY !== y) window.scrollTo({top:y,behavior:'instant'})
      if (!e.detail) host.querySelectorAll<HTMLAnchorElement>('.product_card_thumb a:first-child')[oldCount]?.focus({preventScroll:true})
    } else {
      state.min = 0
      state.max = maxPrice
      if (d.clear !== 'price') {
        for (const name of Object.keys(state.filters)) state.filters[name] = []
      }
      refresh()
      if (link.matches('.filter-mobile-button-white')) filters(false)
    }
  }, {capture:true,signal})
  restore()
}
