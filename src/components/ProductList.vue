<script setup>
import { STOCK_BAJO } from '../composables/useProducts.js'
import { resolveProductImage, isPhotoImage } from '../composables/productImages.js'

defineProps({
  products: {
    type: Array,
    required: true,
  },
  emptyMessage: {
    type: String,
    default: 'No hay productos en el inventario.',
  },
})

defineEmits(['edit', 'delete'])

const priceFormatter = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function formatPrice(value) {
  return `Bs ${priceFormatter.format(Number(value) || 0)}`
}

function imageFor(product) {
  return resolveProductImage(product)
}

function isPhoto(src) {
  return isPhotoImage(src)
}

function stockClass(stock) {
  if (stock === 0) return 'stock-badge--out'
  if (stock <= STOCK_BAJO) return 'stock-badge--low'
  return ''
}

function stockLabel(stock) {
  if (stock === 0) return 'Agotado'
  if (stock <= STOCK_BAJO) return 'Stock bajo'
  return 'En stock'
}
</script>

<template>
  <div class="product-grid">
    <p v-if="products.length === 0" class="empty-state">{{ emptyMessage }}</p>

    <article v-for="product in products" :key="product.id" class="product-card">
      <div class="product-card__media">
        <img
          class="product-card__img"
          :class="{ 'product-card__img--photo': isPhoto(imageFor(product)) }"
          :src="imageFor(product)"
          :alt="product.nombre"
          width="192"
          height="192"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div class="product-card__body">
        <span class="chip">{{ product.categoria }}</span>
        <h3 class="product-card__name">{{ product.nombre }}</h3>
        <p class="product-card__brand">{{ product.marca || 'Sin marca' }}</p>

        <div class="product-card__footer">
          <div class="product-card__price-block">
            <span class="product-card__price">{{ formatPrice(product.precio) }}</span>
            <span class="product-card__state" :class="stockClass(product.stock)">
              {{ stockLabel(product.stock) }}
            </span>
          </div>

          <div class="row-actions">
            <button
              type="button"
              class="btn btn--sm btn--ghost"
              :aria-label="`Editar ${product.nombre}`"
              @click="$emit('edit', product)"
            >
              Editar
            </button>
            <button
              type="button"
              class="btn btn--sm btn--danger"
              :aria-label="`Eliminar ${product.nombre}`"
              @click="$emit('delete', product)"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </article>
  </div>
</template>
