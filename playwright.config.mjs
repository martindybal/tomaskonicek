import {defineConfig} from '@playwright/test'
const baseURL=process.env.TARGET||'http://localhost:4321/tomaskonicek/'
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.ts',timeout:45000,expect:{timeout:8000},
 workers:2,retries:process.env.CI?1:0, reporter:'list',
 use:{baseURL,trace:'off',viewport:{width:1440,height:900}},
 projects:['chromium','webkit'].map(browserName=>({name:browserName,use:{browserName}})),
 webServer:process.env.TARGET?undefined:{command:'npm run preview -- --port 4321',url:baseURL,reuseExistingServer:!process.env.CI,timeout:60000}
})
