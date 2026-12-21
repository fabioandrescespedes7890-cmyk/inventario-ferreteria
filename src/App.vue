<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ProductForm from './components/ProductForm.vue'
import ProductList from './components/ProductList.vue'
import PurchaseSuggestions from './components/PurchaseSuggestions.vue'
import OllamaChat from './components/OllamaChat.vue'
import { STOCK_BAJO, useProducts } from './composables/useProducts.js'

const {
  products,
  addProduct,
  updateProduct,
  deleteProduct,
  totalStock,
  totalValue,
  lowStockCount,
  purchaseSuggestions,
} = useProducts()

const THEME_KEY = 'inventario-ferreteria:theme'

const editingProduct = ref(null)
const formOpen = ref(false)
const searchTerm = ref('')
const filter = ref('todos')
const notice = ref(null)
let noticeTimer = null

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'bajo', label: 'Stock bajo' },
  { id: 'agotado', label: 'Agotados' },
]

// ---- Tema claro / oscuro ----
const theme = ref(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
    // El fondo personalizado es una tinta clara: se limpia para que no pise el modo oscuro
    if (value === 'dark') document.documentElement.style.removeProperty('--bg')
    try {
      localStorage.setItem(THEME_KEY, value)
    } catch {
      // sin almacenamiento: el tema dura solo la sesión
    }
  },
  { immediate: true },
)

// ---- Cambios de fondo claros (5 opciones, solo en tema claro) ----
const bgColors = ['#faf6ef', '#f5f5f5', '#f5f0e6', '#e8f5e9', '#fff3e0']
let bgIndex = 0

function toggleBg() {
  if (theme.value === 'dark') return
  bgIndex = (bgIndex + 1) % bgColors.length
  document.documentElement.style.setProperty('--bg', bgColors[bgIndex])
}

// Búsqueda sin importar mayúsculas ni acentos: "electrica" encuentra "Eléctrica"
function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

const filteredProducts = computed(() => {
  let list = products.value

  if (filter.value === 'bajo') list = list.filter((p) => p.stock > 0 && p.stock <= STOCK_BAJO)
  if (filter.value === 'agotado') list = list.filter((p) => p.stock === 0)

  const term = normalizeText(searchTerm.value)
  if (!term) return list

  return list.filter((product) =>
    [
      product.nombre,
      product.categoria,
      product.marca,
      `Bs ${product.precio}`,
      String(product.precio),
      String(product.stock),
    ].some((value) => normalizeText(value).includes(term)),
  )
})

const emptyMessage = computed(() => {
  if (searchTerm.value.trim()) {
    return `No se encontraron productos para “${searchTerm.value.trim()}”.`
  }
  if (filter.value !== 'todos') {
    return 'No hay productos con este filtro.'
  }
  return 'El inventario está vacío. Agrega el primer producto con el botón “Nuevo producto”.'
})

const valueFormatter = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const formattedTotalValue = computed(() => `Bs ${valueFormatter.format(totalValue.value)}`)

const productCountLabel = computed(() =>
  products.value.length === 1 ? '1 producto' : `${products.value.length} productos`,
)

const resultsLabel = computed(() => {
  const shown = filteredProducts.value.length
  if (!searchTerm.value.trim() && filter.value === 'todos') return productCountLabel.value
  return `${shown} de ${productCountLabel.value}`
})

function showNotice(message) {
  notice.value = message
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice.value = null
  }, 3500)
}

function openCreate() {
  editingProduct.value = null
  formOpen.value = true
}

function handleSave(data) {
  const editing = editingProduct.value

  if (editing) {
    updateProduct(editing.id, data)
    showNotice(`Producto «${data.nombre}» actualizado correctamente.`)
  } else {
    addProduct(data)
    showNotice(`Producto «${data.nombre}» agregado al inventario.`)
  }

  closeForm()
}

function handleEdit(product) {
  editingProduct.value = { ...product }
  formOpen.value = true
}

function closeForm() {
  formOpen.value = false
  editingProduct.value = null
}

function handleDelete(product) {
  const confirmed = window.confirm(`¿Eliminar «${product.nombre}» del inventario?`)
  if (!confirmed) return

  deleteProduct(product.id)
  if (editingProduct.value?.id === product.id) closeForm()
  showNotice(`Producto «${product.nombre}» eliminado del inventario.`)
}

function handleKeydown(event) {
  if (event.key === 'Escape' && formOpen.value) closeForm()
}

watch(formOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

onMounted(() => window.addEventListener('keydown', handleKeydown))

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
  if (noticeTimer) clearTimeout(noticeTimer)
})
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <img
          class="brand__logo"
          src="./assets/hero.png"
          alt=""
          width="343"
          height="361"
          aria-hidden="true"
        />
        <span class="brand__text">
          <h1>Inventario</h1>
          <small>Ferretería</small>
        </span>
      </div>

      <div class="search">
        <svg
          class="search__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.6-3.6" />
        </svg>
        <label for="buscar" class="sr-only">Buscar productos</label>
        <input
          id="buscar"
          v-model="searchTerm"
          type="search"
          placeholder="Buscar nombre, marca o categoría…"
          autocomplete="off"
        />
        <button
          v-if="searchTerm"
          type="button"
          class="search__clear"
          aria-label="Limpiar búsqueda"
          @click="searchTerm = ''"
        >
          ×
        </button>
      </div>

      <div class="topbar__actions">
        <button
          type="button"
          class="btn btn--ghost btn--sm topbar__bg"
          :disabled="theme === 'dark'"
          :title="theme === 'dark' ? 'Disponible en tema claro' : 'Cambiar el tono de fondo'"
          @click="toggleBg"
        >
          Cambiar fondo
        </button>

        <button
          type="button"
          class="icon-btn"
          :aria-label="theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'"
          :title="theme === 'dark' ? 'Tema claro' : 'Tema oscuro'"
          @click="toggleTheme"
        >
          <svg
            v-if="theme === 'dark'"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        </button>
      </div>
    </header>

    <section class="kpis" aria-label="Resumen del inventario">
      <article class="kpi">
        <span class="kpi__label">Productos</span>
        <strong class="kpi__value">{{ products.length }}</strong>
      </article>
      <article class="kpi">
        <span class="kpi__label">Unidades</span>
        <strong class="kpi__value">{{ totalStock }}</strong>
      </article>
      <article class="kpi">
        <span class="kpi__label">Valor del stock</span>
        <strong class="kpi__value">{{ formattedTotalValue }}</strong>
      </article>
      <article class="kpi" :class="{ 'kpi--alert': lowStockCount > 0 }">
        <span class="kpi__label">Stock bajo</span>
        <strong class="kpi__value">{{ lowStockCount }}</strong>
      </article>
    </section>

    <div v-if="notice" class="notice" role="status">
      <span>{{ notice }}</span>
      <button type="button" class="notice__close" aria-label="Cerrar mensaje" @click="notice = null">
        ×
      </button>
    </div>

    <main class="layout">
      <section class="panel panel--list" aria-labelledby="listado-title">
        <div class="list-header">
          <div>
            <h2 id="listado-title">Inventario</h2>
            <p class="list-count">{{ resultsLabel }}</p>
          </div>

          <div class="list-tools">
            <div class="filters" role="group" aria-label="Filtrar por stock">
              <button
                v-for="option in FILTERS"
                :key="option.id"
                type="button"
                class="filter-chip"
                :class="{ 'is-active': filter === option.id }"
                :aria-pressed="filter === option.id"
                @click="filter = option.id"
              >
                {{ option.label }}
              </button>
            </div>

            <button type="button" class="btn btn--primary" @click="openCreate">
              + Nuevo producto
            </button>
          </div>
        </div>

        <ProductList
          :products="filteredProducts"
          :empty-message="emptyMessage"
          @edit="handleEdit"
          @delete="handleDelete"
        />

        <PurchaseSuggestions :suggestions="purchaseSuggestions" />
      </section>

      <aside class="side">
        <OllamaChat :products="products" :suggestions="purchaseSuggestions" />
      </aside>
    </main>

    <div v-if="formOpen" class="modal" @click.self="closeForm">
      <div
        class="modal__card"
        role="dialog"
        aria-modal="true"
        :aria-label="editingProduct ? 'Editar producto' : 'Nuevo producto'"
      >
        <button
          type="button"
          class="modal__close"
          aria-label="Cerrar formulario"
          @click="closeForm"
        >
          ×
        </button>
        <ProductForm :product="editingProduct" @save="handleSave" @cancel="closeForm" />
      </div>
    </div>
  </div>
</template>
