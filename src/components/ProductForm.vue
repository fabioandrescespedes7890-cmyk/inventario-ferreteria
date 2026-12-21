<script setup>
import { reactive, ref, watch, computed } from 'vue'
import { validateProduct } from '../composables/useProducts.js'
import { resolveProductImage } from '../composables/productImages.js'
import {
  CATEGORIAS,
  MARCAS_CONOCIDAS,
  PRODUCTOS,
  buscarProducto,
  esMarcaConocida,
  inferirCategoria,
  inferirMarca,
  marcaEnNombre,
  marcaPerteneceACategoria,
  marcasSugeridas,
  normalizar,
  nombreReconocido,
} from '../composables/catalogo.js'

const props = defineProps({
  product: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['save', 'cancel'])

// Categorías del catálogo (departamentos reales de una ferretería).

// Nombres exactos del catálogo: el selector los lista todos para elegirlos
// (sin escribir) y, al elegir uno, se completan solos categoría y marca
// (ver watch de nombre).
const NOMBRES_SUGERIDOS = PRODUCTOS.map((producto) => producto.nombre)

// Valor del select para cuando el usuario quiera escribir un nombre que no
// está en el catálogo (producto propio o heredado).
const OTRO = '__otro__'

// Marcas del catálogo: también se eligen de la lista (sin escribir).
const MARCAS_SUGERIDAS = MARCAS_CONOCIDAS

function emptyForm() {
  return { nombre: '', categoria: '', marca: '', precio: '', stock: '', imagen: '' }
}

// Última categoría/marca que puso el autocompletado (para no pisar al usuario).
let categoriaAutomatica = ''
let marcaAutomatica = ''

// true cuando el usuario escribió (o borró) la marca a mano: en ese caso el
// autocompletado ya no vuelve a tocarla aunque cambie el nombre.
let marcaManual = false

const form = reactive(emptyForm())
const errors = ref({})

// Categorías visibles en el selector: las predefinidas + la del producto que se
// edita, por si en datos guardados aparece una categoría fuera de la lista.
const categoriasVisibles = ref(CATEGORIAS)

// Producto elegido en el select (valor = nombre exacto del catálogo o OTRO).
const nombreElegida = ref('')
const esNombreLibre = computed(() => nombreElegida.value === OTRO)

// Listas de select: catálogo + lo que traiga el producto que se edita, por si
// en datos guardados hay un nombre/marca fuera de las listas.
const nombresVisibles = ref(NOMBRES_SUGERIDOS)
const marcasVisibles = ref(MARCAS_SUGERIDAS)

// Al elegir un producto del select se copia su nombre al formulario (desde ahí
// los watchers de nombre completan categoría, marca e imagen). Elegir de la
// lista es una decisión explícita: se reactiva el autocompletado y la marca
// se completa sola (aunque antes se hubiera tocado a mano). Al editar no se
// pisa la marca que ya tiene el producto.
watch(nombreElegida, (valor) => {
  if (!valor || valor === OTRO) return
  marcaManual = false
  form.nombre = valor
  if (props.product) return
  const marca = inferirMarca(valor)
  form.marca = marca
  marcaAutomatica = marca
})

watch(
  () => props.product,
  (product) => {
    Object.assign(
      form,
      product
        ? {
            nombre: product.nombre,
            categoria: product.categoria,
            marca: product.marca,
            precio: String(product.precio),
            stock: String(product.stock),
            // Se conserva la imagen existente (ilustración propia o URL antigua)
            imagen: product.imagen ?? '',
          }
        : emptyForm(),
    )
    const categoriaActual = String(product?.categoria ?? '').trim()
    categoriasVisibles.value =
      categoriaActual && !CATEGORIAS.includes(categoriaActual)
        ? [...CATEGORIAS, categoriaActual]
        : CATEGORIAS

    // El select de producto y el de marca muestran también los datos propios
    // del producto que se edita, aunque no estén en el catálogo.
    const nombreActual = String(product?.nombre ?? '').trim()
    nombresVisibles.value =
      nombreActual && !NOMBRES_SUGERIDOS.includes(nombreActual)
        ? [nombreActual, ...NOMBRES_SUGERIDOS]
        : NOMBRES_SUGERIDOS
    const marcaActual = String(product?.marca ?? '').trim()
    marcasVisibles.value =
      marcaActual && !MARCAS_SUGERIDAS.includes(marcaActual)
        ? [marcaActual, ...MARCAS_SUGERIDAS]
        : MARCAS_SUGERIDAS
    nombreElegida.value = nombreActual
    categoriaAutomatica = ''
    marcaAutomatica = ''
    marcaManual = false
    errors.value = {}
  },
  { immediate: true },
)

// Detecta cambios de marca hechos por el usuario (escritura o borrado).
// Cuando el valor es el que puso el autocompletado, no se marca como manual.
watch(
  () => form.marca,
  (marca) => {
    if (!marca) {
      // Borrado: solo cuenta como manual si había una marca automática.
      if (marcaAutomatica) marcaManual = true
      return
    }
    marcaManual = marca !== marcaAutomatica
  },
)

// Al escribir el nombre (agregar y editar):
//  - la marca se completa sola si el nombre la trae escrita (p. ej. "…Bosch"),
//    salvo que el usuario la haya escrito o borrado a mano (marcaManual);
//  - la categoría se completa sola solo al agregar (al editar no se toca la
//    que ya tiene el producto: si no coincide con el nombre, la validación la
//    marcará como incorrecta).
watch(
  () => form.nombre,
  (nombre) => {
    if (!marcaManual && (!form.marca || form.marca === marcaAutomatica)) {
      const marca = inferirMarca(nombre)
      if (marca) {
        form.marca = marca
        marcaAutomatica = marca
      } else if (form.marca === marcaAutomatica) {
        form.marca = ''
        marcaAutomatica = ''
      }
    }

    if (props.product) return // al editar no se altera la categoría
    if (form.categoria && form.categoria !== categoriaAutomatica) return
    const sugerida = inferirCategoria(nombre)
    if (sugerida) {
      form.categoria = sugerida
      categoriaAutomatica = sugerida
    } else if (form.categoria === categoriaAutomatica) {
      form.categoria = ''
      categoriaAutomatica = ''
    }
  },
)

// ---------------------------------------------------------------------------
// Validación visual contra el catálogo de ferretería (agregar y editar).
// Marca cada campo como correcto (verde) o incorrecto (rojo). Cualquier campo
// en rojo (nombre, categoría o marca) bloquea el guardado.
// ---------------------------------------------------------------------------

// Texto seguro de un campo del formulario: evita el TypeError
// "Cannot read properties of undefined (reading 'trim')" si un campo
// transitorio queda undefined (p. ej. durante un HMR del dev server).
const texto = (valor) => String(valor ?? '').trim()

const estadoNombre = computed(() => {
  const nombre = texto(form.nombre)
  if (!nombre) return null
  if (buscarProducto(nombre)) {
    return { tipo: 'ok', texto: '✓ Nombre exacto del catálogo de ferretería' }
  }
  return nombreReconocido(nombre)
    ? { tipo: 'ok', texto: '✓ Nombre reconocido en el catálogo de ferretería' }
    : {
        tipo: 'bad',
        texto: '✕ No reconozco este producto; usa un nombre de ferretería (ej. "Taladro percutor Bosch PSB 1000 RE")',
      }
})

const categoriaSugerida = computed(() => inferirCategoria(texto(form.nombre)))

const estadoCategoria = computed(() => {
  const sugerida = categoriaSugerida.value
  if (!form.categoria) {
    return sugerida ? { tipo: 'muted', texto: `Sugerida: «${sugerida}»` } : null
  }
  if (!sugerida) return null
  return form.categoria === sugerida
    ? { tipo: 'ok', texto: '✓ Coincide con el nombre del producto' }
    : {
        tipo: 'bad',
        texto: `✕ No coincide con el nombre; debería ser «${sugerida}»`,
      }
})

// Validación estricta de la marca (bloquea el guardado si falla):
//  - si el nombre menciona una marca conocida, la marca elegida debe ser
//    exactamente esa;
//  - si el nombre no menciona marca, la elegida debe pertenecer al rubro
//    (categoría) del producto: no se permite mezclar rubros.
const estadoMarca = computed(() => {
  const marca = texto(form.marca)
  const enNombre = marcaEnNombre(texto(form.nombre))
  const categoria = texto(form.categoria)
  const rubro = categoria || 'sin rubro'
  const opciones = categoria ? marcasSugeridas(categoria, marca) : []
  const usa = opciones.length ? ` Usa: ${opciones.join(', ')}.` : ''

  // 1) El nombre menciona una marca → debe ser exactamente esa
  //    (en ese caso la recomendación es solo esa marca).
  if (enNombre) {
    if (normalizar(marca) !== normalizar(enNombre)) {
      return {
        tipo: 'bad',
        texto: `Marca no coincide (rubro: ${rubro}). Usa: ${enNombre}.`,
      }
    }
    return { tipo: 'ok', texto: `✓ Marca «${marca}» coincide con el nombre` }
  }

  if (!marca) return null

  // 2) Debe pertenecer al rubro (categoría) del producto.
  if (!esMarcaConocida(marca) || (categoria && !marcaPerteneceACategoria(marca, categoria))) {
    return { tipo: 'bad', texto: `Marca no coincide (rubro: ${rubro}).${usa}` }
  }
  return { tipo: 'ok', texto: '✓ Marca válida para este rubro' }
})

// true si algún campo está en rojo: el botón de guardar queda deshabilitado.
const hayError = computed(() =>
  [estadoNombre.value, estadoCategoria.value, estadoMarca.value].some(
    (estado) => estado?.tipo === 'bad',
  ),
)

// Imagen que mostrará la tarjeta con los datos actuales del formulario.
// Se deduce sola: primero por el nombre y luego por la categoría.
const previewImagen = computed(() => {
  if (!form.nombre && !form.categoria && !form.imagen) return ''
  return resolveProductImage({
    nombre: form.nombre,
    imagen: form.imagen,
    categoria: form.categoria,
  })
})

function handleSubmit() {
  const validation = validateProduct(form)
  // Validación estricta: cualquier campo en rojo impide guardar
  // (nombre, categoría y marca), no solo la marca.
  if (estadoNombre.value?.tipo === 'bad') validation.nombre = estadoNombre.value.texto
  if (estadoCategoria.value?.tipo === 'bad') {
    validation.categoria = estadoCategoria.value.texto
  }
  if (estadoMarca.value?.tipo === 'bad') validation.marca = estadoMarca.value.texto
  errors.value = validation
  if (Object.keys(validation).length > 0) return

  emit('save', {
    nombre: texto(form.nombre),
    categoria: texto(form.categoria),
    marca: texto(form.marca),
    precio: Number(form.precio),
    stock: Number(form.stock),
    imagen: texto(form.imagen),
  })

  if (!props.product) {
    Object.assign(form, emptyForm())
    errors.value = {}
    marcaManual = false
    nombreElegida.value = ''
  }
}

function handleCancel() {
  errors.value = {}
  emit('cancel')
}
</script>

<template>
  <form class="product-form" novalidate @submit.prevent="handleSubmit">
    <div class="form-heading">
      <h2>{{ product ? 'Editar producto' : 'Nuevo producto' }}</h2>
      <p>
        {{
          product
            ? 'Actualiza los datos y guarda los cambios.'
            : 'Completa los datos para agregarlo al inventario.'
        }}
      </p>
    </div>

    <div class="field">
      <label for="nombre">Producto <span class="required">*</span></label>
      <select
        id="nombre"
        v-model="nombreElegida"
        :aria-invalid="Boolean(errors.nombre)"
        :class="{
          'is-ok': estadoNombre?.tipo === 'ok',
          'is-bad': estadoNombre?.tipo === 'bad',
        }"
      >
        <option value="" disabled>Selecciona un producto de la lista</option>
        <option v-for="nombre in nombresVisibles" :key="nombre" :value="nombre">
          {{ nombre }}
        </option>
        <option :value="OTRO">Otro (escribir el nombre…)</option>
      </select>
      <input
        v-if="esNombreLibre"
        id="nombre-libre"
        v-model.trim="form.nombre"
        type="text"
        placeholder="Escribe el nombre del producto"
        autocomplete="off"
        :class="{
          'is-ok': estadoNombre?.tipo === 'ok',
          'is-bad': estadoNombre?.tipo === 'bad',
        }"
      />
      <p class="field-hint">
        Elige el producto de la lista; categoría, marca e imagen se completan solas.
      </p>
      <p
        v-if="estadoNombre"
        class="field-status"
        :class="['field-status', 'field-status--' + estadoNombre.tipo]"
      >
        {{ estadoNombre.texto }}
      </p>
      <p v-if="errors.nombre" class="field-error">{{ errors.nombre }}</p>
    </div>

    <div class="field">
      <label for="categoria">Categoría <span class="required">*</span></label>
      <select
        id="categoria"
        v-model="form.categoria"
        :aria-invalid="Boolean(errors.categoria)"
        :class="{
          'is-ok': estadoCategoria?.tipo === 'ok',
          'is-bad': estadoCategoria?.tipo === 'bad',
        }"
      >
        <option value="" disabled>Selecciona una categoría</option>
        <option v-for="categoria in categoriasVisibles" :key="categoria" :value="categoria">
          {{ categoria }}
        </option>
      </select>
      <p class="field-hint">Se completa sola según el nombre; puedes cambiarla.</p>
      <p
        v-if="estadoCategoria"
        class="field-status"
        :class="['field-status', 'field-status--' + estadoCategoria.tipo]"
      >
        {{ estadoCategoria.texto }}
      </p>
      <p v-if="errors.categoria" class="field-error">{{ errors.categoria }}</p>
    </div>

    <!-- Vista previa de imagen OCULTA (se guarda la lógica: previewImagen
         sigue calculándose y la imagen se conserva/cambia al guardar). -->
    <div v-if="previewImagen" v-show="false" class="image-hint" aria-hidden="true">
      <img class="image-hint__thumb" :src="previewImagen" alt="" width="56" height="42" />
      <span>La imagen se elige sola según el nombre y la categoría</span>
    </div>

    <div class="field">
      <label for="marca">Marca</label>
      <select
        id="marca"
        v-model="form.marca"
        :class="{
          'is-ok': estadoMarca?.tipo === 'ok',
          'is-warn': estadoMarca?.tipo === 'warn',
          'is-bad': estadoMarca?.tipo === 'bad',
        }"
      >
        <option value="">Sin marca</option>
        <option v-for="marca in marcasVisibles" :key="marca" :value="marca">
          {{ marca }}
        </option>
      </select>
      <p
        v-if="estadoMarca"
        class="field-status"
        :class="['field-status', 'field-status--' + estadoMarca.tipo]"
      >
        {{ estadoMarca.texto }}
      </p>
      <p v-if="errors.marca" class="field-error">{{ errors.marca }}</p>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="precio">Precio (Bs) <span class="required">*</span></label>
        <input
          id="precio"
          v-model="form.precio"
          type="number"
          min="0"
          step="0.01"
          inputmode="decimal"
          placeholder="0.00"
          :aria-invalid="Boolean(errors.precio)"
        />
        <p v-if="errors.precio" class="field-error">{{ errors.precio }}</p>
      </div>

      <div class="field">
        <label for="stock">Stock <span class="required">*</span></label>
        <input
          id="stock"
          v-model="form.stock"
          type="number"
          min="0"
          step="1"
          inputmode="numeric"
          placeholder="0"
          :aria-invalid="Boolean(errors.stock)"
        />
        <p v-if="errors.stock" class="field-error">{{ errors.stock }}</p>
      </div>
    </div>

    <div class="form-actions">
      <button type="submit" class="btn btn--primary" :disabled="hayError">
        {{ product ? 'Guardar cambios' : 'Agregar producto' }}
      </button>
      <button v-if="product" type="button" class="btn btn--ghost" @click="handleCancel">
        Cancelar edición
      </button>
    </div>
  </form>
</template>
