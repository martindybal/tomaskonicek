import models from './data/models.json'

export type Model = (typeof models)[number]
type Parameter = keyof Model['specs']
const byId = new Map(models.map(model => [model.id, model]))
export const offer = models.filter(m => m.available)
export const pageSize = 12
export const stepSize = 4
export const maxPrice = 172_000

// Při sestavení lokalizuje původní adresy společná vrstva, po kliknutí už přímo zde.
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
export function local(html: string) {
  return html.replace(/(src|href)="(\/[^"]*)"/g, (_, attr, url: string) => {
    const path = attr === 'href' && !url.includes('.') && !url.endsWith('/') ? url + '/' : url
    return `${attr}="${base}${path}"`
  })
}
export function findModel(id: string) {
  const m = byId.get(id)
  return m && { ...m, image: base + m.image }
}
export const modelName = (id: string) => byId.get(id)?.name
export function modelId(url: string) {
  const slug = url.split(/[?#]/)[0].split('/').filter(Boolean).pop()
  return slug && models.find(m => decodeURIComponent(m.slug) === decodeURIComponent(slug))?.id
}
function required(id: string) {
  const m = byId.get(id)
  if (!m) throw new Error(`Neznámé ID modelu ${id}`)
  return m
}
export function money(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč'
}
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"','&quot;')
const detail = (m: Model) => '/klimatizace-modely/' + escape(m.slug)
const warranty = (m: Model) => {
  const years = Number.parseInt(m.specs.warranty, 10)
  return `${years} ${years === 1 ? 'rok' : years < 5 ? 'roky' : 'let'} záruka`
}
function request(m: Model) {
  return `<a href="#poptavka" data-request="model" data-model-id="${m.id}" data-subject="${escape(m.name)}">Poptat</a>`
}
function compare(m: Model, label: string) {
  return `<a href="/porovnavac" data-compare="${m.id}" aria-label="Porovnat ${escape(m.name)}">${label}</a>`
}

const installation = 'Včetně profi montáže na míru'
const advice = {
  warranty: 'V délce roků',
  noise: 'Hlučnost vnitřní jednotky\nNormální dýchání 10 dB\nLednice 32 až 47 dB',
  output: 'Výkon klimatizace označuje množství tepla, které dokáže zařízení odebrat (chladicí výkon) nebo dodat (tepelný výkon) do místnosti. Výkon se však nerovná spotřebě klimatizace.',
  input: 'Hodnota, která udává, kolik elektrické energie klimatizace spotřebuje, když je v provozu.',
  efficiency: 'Od nejúspornější A+++ až po nejméně úspornou A.',
  dimensions: 'Šířka × Výška × Hloubka',
  fitting: 'Odborná montáž je u nás vždy zahrnuta v cenové nabídce. Za nacenění a poradenství neplatíte ani korunu.'
}
function icon(number: number) {
  const title = number === 14 ? 'Chlazení' : number === 13 ? 'Topení' : ''
  const [width,height] = [[15,20],[20,20],[18,20],[18,16],[18,18],[40,40],[20,20]][number-13]
  return `<img src="/images/icons/icon${number}.svg" width="${width}" height="${height}" alt="${title}">`
}
function hint(text?: string, styled = true) {
  if (!text) return ''
  return `<img ${styled ? 'class="pc_tooltip_img"' : ''} src="/images/icons/icon17.svg" width="18" height="18" alt="" tabindex="0" role="button" aria-label="${escape(text)}" data-toggle="tooltip" data-placement="top" title="${escape(text)}">`
}
const parameters: Array<[Parameter, string, string?]> = [
  ['warranty', 'Záruka', advice.warranty],
  ['space', 'Aplikační prostor do'],
  ['noise', 'Hlučnost vnitřní jednotky', advice.noise],
  ['coolingOutput', 'Výkon chlazení', advice.output],
  ['heatingOutput', 'Výkon topení', advice.output],
  ['heatingInput', 'Příkon topení (spotřeba)', advice.input],
  ['coolingInput', 'Příkon chlazení (spotřeba)', advice.input],
  ['coolingClass', 'En.třída chlazení', advice.efficiency],
  ['heatingClass', 'En.třída topení', advice.efficiency],
  ['indoorSize', 'Rozměr vnitřní jednotky', advice.dimensions],
  ['outdoorSize', 'Rozměr venkovní jednotky', advice.dimensions],
  ['heatingMinimum', 'Provoz vytápění do'],
  ['wifi', 'Wi-Fi']
]
function summary(m: Model, full = false) {
  const metrics: Array<[string, string, [number, string | null][]]> = [
    ['Do prostoru až', '', [[15, m.specs.space.replace('m3', 'm³')]]],
    ['Hlučnost', advice.noise, [[16, m.specs.noise]]],
    ['Výkon', advice.output, [[14, m.specs.coolingOutput], [13, m.specs.heatingOutput]]],
    ['Spotřeba', advice.input, [[14, m.specs.coolingInput], [13, m.specs.heatingInput]]],
    ['Energetická třída', advice.efficiency, [[14, m.specs.coolingClass], [13, m.specs.heatingClass]]]
  ]
  return metrics.map(([label, tip, data], i) => {
    const entries = data.map(([n,v]) => {
      if (!v) return ''
      return full ? `<span>${icon(n)} ${escape(v)}</span>` : `<li>${icon(n)} <span>${escape(v)}</span></li>`
    }).join('')
    if (full) return `<div class="single-hepp-info-yz${i===4 ? ' sm-width' : ''}">
      <span>${label}</span>
      ${i < 2 ? entries : `<div class="double-info-yz${i === 4 ? ' sm-flex' : ''}">${entries}</div>`}
      ${tip ? `<div class="question-icon">${hint(tip)}</div>` : ''}
    </div>`
    return `<div class="col-${i === 4 ? 12 : 6}"><div class="product_details${tip ? ' position-relative' : ''}">
      <h6>${label}</h6><ul${i === 4 ? ' class="d-flex align-items-center justify-content-center gap-2"' : ''}>${entries}</ul>
      ${hint(tip)}</div></div>`
  }).join('')
}

export function card(m: Model, featured = false) {
  const href = detail(m)
  const name = escape(m.name)
  const vat = `vč. DPH ${m.vat}%`
  const badge = m.sale && (featured ? `<span>${escape(m.sale)}</span>` : `<a class="akcicka" href="${href}">${escape(m.sale)}</a>`)
  const box = featured ? (m.before ? `<del>${money(m.before)}</del>` : '')
    : m.before ? `<div class="product_price_action_box"><div>${money(m.before)}</div><div>${vat}</div></div>`
    : `<div class="product_price_nonaction_box">${vat}</div>`
  const white = featured ? ' style="background: white"' : ''
  return `<div class="product_card" data-product="${m.id}">
    <div class="card_header"><div class="row">
      <div class="col-6"><div class="product_card_thumb position-relative">
        <a href="${href}"${white}><img src="${escape(m.image)}" width="${m.imageWidth}" height="${m.imageHeight}" alt="${name}" loading="lazy"${white}></a> ${badge}
      </div></div>
      <div class="col-6"><div class="product_card_warrrenty">
        <h5>${escape(m.tags[0] ?? '')}</h5><h6>${warranty(m)}</h6>
        <span${featured ? '' : ' class="d-inline-block"'}>${icon(13)} ${icon(14)}</span>
      </div></div>
    </div></div>
    <div class="card_body">
      <h3>${featured ? name : `<a href="${href}">${name}</a>`}</h3>
      <div class="row g-2">${summary(m)}</div>
    </div>
    <div class="card_footer"><div class="row"><div class="col-12">
      <div class="product_price"><h2>${money(m.price)} ${box}</h2>${compare(m, icon(18))}</div>
      <div class="product_price_terms"><p>${icon(19)}${installation} ${hint(advice.fitting, false)}</p></div>
      <div class="product_card_btn"><ul><li><a href="${href}">Zobrazit více</a></li><li>${request(m)}</li></ul></div>
    </div></div></div>
  </div>`
}
export function grid(items: Model[]) {
  return items.map(m => `<div class="col-md-6"><div class="product_card_wrapper">${card(m)}</div></div>`).join('')
}
export function pagination(count: number, page: number, hasMore: boolean) {
  const pages = Math.ceil(count / pageSize)
  const path = (i: number) => '/klimatizace-modely' + (i > 1 ? '/strana/' + i : '')
  const link = (i: number, label: string) => `<li${i === page ? ' class="active"' : ''}><a href="${path(i)}" data-catalog-page="${i}">${label}</a></li>`
  const list = pages < 2 ? '' : `<div class="paginator"><ul>
    ${page>1 ? link(page-1, '« Předchozí') : ''}
    ${Array.from({length: pages}, (_,i) => link(i+1, String(i+1))).join('')}
    ${page < pages ? link(page+1, 'Další »') : ''}
  </ul><div class="clear"></div></div>`
  return `<div class="card_vat_include"><span>Ceny jsou uvedeny včetně DPH 12%</span></div>
    <div id="snippet--discussionButton">${hasMore ? `<a class="any-show-more" data-catalog-more href="${path(page+1)}">Zobrazit další</a>` : ''}</div>
    ${list}`
}
function listing(page: number) {
  return `<div class="row g-3" id="snippet--produkty" data-catalog="${page}">
    ${grid(offer.slice((page-1)*pageSize, page*pageSize))}
    <div class="col-12" data-catalog-end>${pagination(offer.length,page,page*pageSize<offer.length)}</div>
  </div>`
}

function tags(m: Model, mobile = false) {
  return m.tags.map((tag,i) => {
    const text = i===0 && m.firstTagBold ? `<b>${escape(tag)}</b>` : mobile ? `<span>${escape(tag)}</span>` : escape(tag)
    return mobile ? `<div class="single-tag-yz">${text}</div>` : `<li>${text}</li>`
  }).join('')
}
function mobileTitle(m: Model) {
  return `<div class="smd-title-tag-yz d-lg-none">
    <div class="smd-title-yz"><h1>${escape(m.name)}</h1></div>
    <div class="product-tags">${tags(m, true)}</div>
  </div>`
}
function photo(m: Model) {
  return `<div class="hisense-full-img-yz"><img src="${escape(m.photo)}" alt="${escape(m.name)}" fetchpriority="high">
    ${m.sale ? `<div class="barnd-yz"><span>${escape(m.sale)}</span></div>` : ''}
  </div>`
}
const check = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
  <circle cx="10" cy="10" r="10" fill="#1E1E1E"></circle>
  <path d="M4.44446 10.5555L7.77779 13.8889L15.5556 6.11108" stroke="#F9F9F9" stroke-width="2"></path>
</svg>`
function info(m: Model) {
  const purchase = `<div class="price-line-yz">
    <h3>${money(m.price)}
    <div class="product_price_detail_action_box">
      ${m.before ? `<div class="product-detail-del">${money(m.before)}</div>` : ''}
      <div class="product-detail-tax">vč. DPH ${m.vat}%</div>
    </div></h3>
  </div>
  <div class="price-list-yz">
    <ul><li>vč. DPH ${m.vat} %</li><li>${check} ${installation}</li><li>${hint(advice.fitting, false)}</li></ul>
  </div>
  <div class="poptat-button-yz">${request(m)}</div>`
  const alternative = `<div class="poptat-button-yz"><div class="grid-button-alternatives">
    <a href="/klimatizace-modely">Vybrat alternativu</a>
    <a href="/pruvodce-start">Průvodce výběrem</a>
  </div></div>`
  return `<div class="hisense-right-yz" data-product="${m.id}">
    <div class="hright-title-yz d-none d-lg-block"><h1>${escape(m.name)}</h1></div>
    <div class="hright-list-yz d-none d-lg-block"><ul>${tags(m)}</ul></div>
    <div class="hepp-info-yz">
      ${summary(m,true)}
      <a href="#tech" id="last-shi-yz" class="single-hepp-info-yz sm-width">
        <span>Technická specifikace <i class="fas fa-chevron-right"></i></span>
      </a>
    </div>
    ${m.available ? '' : '<section class="product-available"><b>Nedostupné</b></section>'}
    <section class="price-bynow-button-yz">
      ${m.available ? purchase : alternative}
      <div class="share-icon-yz">
        ${m.available ? `<div class="single-icon-yz"><span><img src="/images/Group79.png" alt=""></span> ${compare(m,'Porovnat')}</div>` : ''}
        <div class="single-icon-yz"><span><i class="fas fa-share-alt"></i></span> <a class="a2a_dd" href="https://www.addtoany.com/share">Sdílet</a></div>
      </div>
    </section>
  </div>`
}
function spec(m: Model) {
  const row = ([key,label]: [Parameter,string,string?]) => {
    const value = m.specs[key]
    return value ? `<div class="single-info-line-yz">
      <div class="sil-left-yz"><span>${label}</span></div>
      <div class="sil-right-yz"><b>${escape(value)}</b></div>
    </div>` : ''
  }
  return `<section class="specifikace-area-yz" id="tech">
    <div class="container"><div class="specifikace-wrpper-yz"><div class="row">
      <div class="col-lg-7"><div class="specifikace-left-yz"><div class="sl-title-yz">
        <h3>Technická specifikace</h3><div class="sl-info-table">${parameters.map(row).join('')}</div>
      </div></div></div>
      <div class="col-lg-5"><div id="specifikace-right-yz" class="specifikace-right-yz">
        <div class="sright-top-yz">
          <div class="srt-left-yz"><img src="${escape(m.image)}" width="${m.imageWidth}" height="${m.imageHeight}" alt="${escape(m.name)}" loading="lazy"></div>
          <div class="srt-right-yz">
            <h4>${escape(m.name)}</h4><div class="srtr-price-yz"><h3 style="display: unset">${money(m.price)}
              ${m.before ? `<br><del>${money(m.before)}</del>` : ''}
            </h3></div>
            <p>vč. DPH ${m.vat} %</p>${request(m)}
          </div>
        </div>
        ${m.files.map(f => `<div class="sright-middle-yz">
          <div class="srm-left-yz"><h3>${escape(f.title)}</h3></div>
          <div class="srm-right-yz"><a href="${escape(f.href)}"><img src="/images/downloadIcon.png" alt="" style="width: 40px; height: 40px"> Stáhnout</a></div>
        </div>`).join('')}
      </div></div>
    </div></div></div>
  </section>`
}

// Na detailu přebíráme zvýraznění původních doporučení. Pro vlastní výběr
// srovnáváme čísla se stejnou jednotkou (nikdy např. 8 > 12,5 podle textu).
function bestValue(m: Model, key: Parameter, items: Model[]) {
  const value = (model: Model) => {
    const text = model.specs[key]
    if (!text) return NaN
    if (key === 'wifi' || key.endsWith('Size')) return NaN
    if (key === 'space' && text.includes(' x ')) return NaN
    if (key.endsWith('Class')) return text.length
    const n = parseFloat(text.replace(',','.'))
    return key === 'noise' || key.endsWith('Input') || key === 'heatingMinimum' ? -n : n
  }
  const numbers = items.map(value)
  if (numbers.some(Number.isNaN)) return false
  return Math.max(...numbers) === value(m)
}
function comparison(items: Model[], mode: 'detail' | 'guide' | 'custom', guideHighlights?: string[]) {
  const custom = mode === 'custom'
  const title = custom ? 'Vybrané klimatizace' : mode === 'guide' ? 'Modely klimatizací pro Vás' : 'Lepší klimatizace na dosah'
  const subtitle = custom ? '<p class="comparator-small-description">Modely přidáte na produktové stránce daného modelu.</p>' : ''
  const labels = parameters.map(([,label,tip])=>`<div>${label} &nbsp; ${hint(tip)}</div>`).join('')
  const columns = items.map((m,i)=>{
    const current = i === 0 && mode === 'detail'
    const highlights = (mode === 'detail' ? items[0].highlights[i] : guideHighlights?.[i])?.split(' ')
    const rows = parameters.map(([key,label]) => {
      const best = highlights ? highlights.includes(key) : bestValue(m,key,items)
      const value = key === 'warranty' ? warranty(m) : m.specs[key] ?? 'N/A'
      return `<div class="c-val${best ? ' best' : ''}"><div class="d-lg-none">${label}</div><span class="mobile-bold">${escape(value)}</span></div>`
    }).join('')
    const last = m.available ? `<span>${money(m.comparisonPrice ?? m.price)}</span>
      <small>Montáž v ceně</small>
      ${custom || current ? request(m) : `<a href="${detail(m)}">Zobrazit více</a>`}`
      : `<span></span><small></small><a style="background-color:#757575" href="${detail(m)}">Nedostupné</a>`
    return `<div class="c-col" data-product="${m.id}">
      <div class="c-head">
        <a href="${detail(m)}"><img src="${escape(m.image)}" style="width:auto;height:auto" width="${m.imageWidth}" height="${m.imageHeight}" alt="${escape(m.name)}" loading="lazy"></a>
        <h2><a href="${detail(m)}">${escape(m.name)}</a>
          ${custom ? `<a class="color-primary-red" aria-label="Odebrat ${escape(m.name)}" href="/porovnavac" data-remove="${m.id}"><i class="fas fa-times"></i></a>` : ''}
        </h2>
        ${current ? '<div class="view-now">Právě prohlížíte</div>' : ''}
      </div>
      <div class="c-values">${rows}<div class="c-last-row">${last}</div></div>
    </div>`
  }).join('')
  return `<div class="comp-abs-title d-lg-none">${title} ${subtitle}</div>
    <div class="comparator" id="snippet-comparator-data">
      <div class="c-col first-col"><div class="c-title"><h2>${title}</h2>${subtitle}</div>
        <div class="c-labels">${labels}<div style="border-bottom:none">Cena</div></div>
      </div>
      <div class="c-container" tabindex="0" role="region" aria-label="${title}">${columns}</div>
    </div>
    ${mode === 'guide' ? '' : '<div class="comparator-small-text-left">Ceny jsou uvedeny včetně DPH 12%</div>'}`
}
export function renderGuide(ids: string[], highlights?: string[]) {
  return local(comparison(ids.map(required), 'guide', highlights))
}
export function renderComparison(ids: string[]) {
  return local(comparison(ids.map(required), 'custom'))
}
export function renderCatalog(html: string) {
  return html.replace(/@@(CATALOG|FEATURED|MOBILE|PHOTO|INFO|SPEC|RECOMMEND|NAME):(\d+)@@/g, (_,kind,id)=>{
    if (kind === 'CATALOG') return listing(Number(id))
    const m = required(id)
    switch (kind) {
      case 'FEATURED': return card(m,true)
      case 'MOBILE': return mobileTitle(m)
      case 'PHOTO': return photo(m)
      case 'INFO': return info(m)
      case 'SPEC': return spec(m)
      case 'RECOMMEND': return m.recommendations.length ? `<div class="container">${comparison([m,...m.recommendations.map(required)],'detail')}</div>` : ''
      default: return escape(m.name)
    }
  })
}

