import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

// Tema aplicado antes de montar la app para evitar el flash de tema claro
const THEME_KEY = 'inventario-ferreteria:theme'

try {
  const saved = localStorage.getItem(THEME_KEY)
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme =
    saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light'
} catch {
  document.documentElement.dataset.theme = 'light'
}

createApp(App).mount('#app')
