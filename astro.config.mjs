import {defineConfig} from 'astro/config'
import {finish} from './scripts/pages.mjs'
const base = '/tomaskonicek/'
export default defineConfig({
 site: 'https://www.dybal.it', base, output:'static', trailingSlash:'always',
 devToolbar:{enabled:false}, compressHTML:false,
 prefetch:{prefetchAll:false, defaultStrategy:'hover'},
 integrations:[{name:'pages',hooks:{'astro:build:done':({dir})=>finish(dir,base)}}]
})
