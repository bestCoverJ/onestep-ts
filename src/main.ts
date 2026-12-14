import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import 'virtual:uno.css'
import './assets/styles/fonts.scss'

createApp(App).use(router).use(createPinia()).mount('#app')

// The SC stylesheet contains per-range WOFF2 declarations. Never wait for
// the CDN before mounting, and never preload the entire CJK font.
const chineseFonts = document.createElement('link')
chineseFonts.rel = 'stylesheet'
chineseFonts.href = 'https://cdn.jsdelivr.net/npm/@fontsource-variable/noto-sans-sc@5.3.2/index.css'
chineseFonts.crossOrigin = 'anonymous'
chineseFonts.referrerPolicy = 'no-referrer'
document.head.append(chineseFonts)
