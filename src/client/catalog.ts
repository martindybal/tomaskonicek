let active: AbortController | undefined
const compareKey = 'tk-compare'
let memory: string[] = []

function selected(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(compareKey) ?? '[]')
    if (Array.isArray(saved)) return [...new Set(saved.filter((id: unknown): id is string =>
      typeof id === 'string' && /^\d+$/.test(id)))]
  } catch { /* soukromé okno může úložiště zakázat */ }
  return memory
}
function save(ids: string[]) {
  memory = ids
  try { localStorage.setItem(compareKey, JSON.stringify(ids)) } catch { /* paměť po dobu návštěvy */ }
}
function duplicate() {
  document.querySelector('[data-duplicate]')?.remove()
  const msg = document.createElement('div')
  msg.className = 'custom-flash-message'
  msg.setAttribute('role','status')
  msg.dataset.duplicate = ''
  msg.innerHTML = `<div class="custom-flash-message-box info">
    <button type="button" class="custom-flash-message-icon" aria-label="Zavřít upozornění"><i class="fas fa-times"></i></button>
    Klimatizace je již zařazena v porovnávacím nástroji.
  </div>`
  msg.querySelector('button')!.onclick = () => msg.remove()
  document.body.append(msg)
  setTimeout(() => msg.remove(), 4800)
}

function comparator(signal: AbortSignal) {
  const box = document.querySelector<HTMLElement>('[data-comparator]')
  const heading = document.querySelector<HTMLAnchorElement>('.porovnavac-left-yz .dual-btn a')
  const original = heading?.cloneNode(true) as HTMLAnchorElement | undefined
  const empty = box?.querySelector('.emptyComparatorMsg')
  let previousIds = ''
  async function render() {
    if (!box || !heading || !empty || !original || signal.aborted) return
    const saved = selected()
    const { renderComparison, offer } = saved.length ? await import('../catalog') : { renderComparison: () => '', offer: [] }
    if (signal.aborted) return
    const ids = saved.filter(id => offer.some(m => m.id === id))
    if (saved.length !== ids.length) save(ids)
    if (previousIds === ids.join(',')) return
    previousIds = ids.join(',')
    const x = box.querySelector('.c-container')?.scrollLeft ?? 0
    if (ids.length) {
      box.innerHTML = renderComparison(ids)
      box.querySelector('.c-container')!.scrollLeft = x
      heading.textContent = 'Zpět na katalog klimatizací'
      heading.removeAttribute('style')
    } else {
      box.replaceChildren(empty)
      heading.textContent = original.textContent
      heading.style.cssText = original.style.cssText
    }
  }
  if (box) {
    void render()
    window.addEventListener('storage', () => void render(), { signal })
    window.addEventListener('pageshow', () => void render(), { signal })
  }
  document.addEventListener('click', event => {
    const a = (event.target as Element).closest<HTMLElement>('[data-compare],[data-remove]')
    if (!a || event.defaultPrevented) return
    const { compare, remove } = a.dataset
    const list = selected()
    if (remove) {
      event.preventDefault()
      const index = list.indexOf(remove)
      save(list.filter(id => id !== remove))
      void render().then(() => {
        if (signal.aborted) return
        const options = box?.querySelectorAll<HTMLAnchorElement>('[data-remove]')
        const next = options?.[index] ?? options?.[index-1] ?? box?.querySelector<HTMLAnchorElement>('.emptyComparatorMsg')
        next?.focus({preventScroll:true})
      })
    } else if (compare) {
      if (list.includes(compare)) {
        event.preventDefault()
        duplicate()
      } else {
        // Následuje běžný přechod na /porovnavac, i v nové kartě.
        save([...list, compare])
      }
    }
  }, {capture:true, signal})
}

function tooltips(signal: AbortSignal) {
  let target: HTMLElement | null = null
  let tooltip: HTMLElement | null = null
  const hide = () => {
    target?.removeAttribute('aria-describedby')
    tooltip?.remove()
    tooltip = target = null
  }
  function show(element: HTMLElement) {
    if (element === target) return
    const text = element.title || element.dataset.bsOriginalTitle || element.getAttribute('aria-label')
    hide()
    if (!text) return
    target = element
    element.dataset.bsOriginalTitle = text
    element.removeAttribute('title')
    element.setAttribute('aria-describedby', 'tk-tooltip')
    const box = document.createElement('div')
    tooltip = box
    box.id = 'tk-tooltip'
    box.className = 'tooltip bs-tooltip-top show'
    box.setAttribute('role','tooltip')
    box.innerHTML = '<div class="tooltip-inner"></div>'
    box.firstElementChild!.textContent = text
    box.style.cssText='position:fixed;pointer-events:none;white-space:pre-line;z-index:1100'
    const dialog = element.closest('dialog')
    ;(dialog ?? document.body).append(box)
    const {top, left, width, bottom} = element.getBoundingClientRect()
    box.style.left = `${Math.max(4, Math.min(innerWidth-box.offsetWidth-4,left + (width-box.offsetWidth)/2))}px`
    box.style.top = `${top >= box.offsetHeight+6 ? top-box.offsetHeight-6 : bottom+6}px`
  }
  const selector='[data-toggle="tooltip"]'
  for (const event of ['pointerover','focusin','click']) {
    document.addEventListener(event, e => {
      const to = (e.target as Element).closest<HTMLElement>(selector)
      if (to) show(to)
      else if (event === 'click') hide()
    }, {signal})
  }
  document.addEventListener('pointerout', e => { if (e.target === target && e.pointerType === 'mouse') hide() }, {signal})
  document.addEventListener('focusout', e => { if (e.target === target) hide() }, {signal})
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide() }, {signal})
  document.addEventListener('scroll', hide, {signal,capture:true,passive:true})
  signal.addEventListener('abort',hide)
}

export function initCatalog() {
  active?.abort()
  active = new AbortController()
  const { signal } = active
  comparator(signal)
  tooltips(signal)
  const grid = document.querySelector<HTMLElement>('[data-catalog]')
  if (grid) {
    void import('./listing').then(({setupListing})=>{
      if (!signal.aborted) setupListing(grid, signal)
    })
  }
}
