<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { STOCK_BAJO, STOCK_OBJETIVO } from '../composables/useProducts.js'

const props = defineProps({
  products: { type: Array, default: () => [] },
  suggestions: { type: Array, default: () => [] },
})

// --- Persistencia de modelo seleccionado en localStorage ---
const STORAGE_KEY = 'ollama-selected-model-qwen-fabio'

// Cargar modelo guardado al iniciar (si existe en localStorage)
let savedModel = ''
try {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) savedModel = saved
} catch {
  // Si no hay localStorage, continuar vacío
}
const selectedModel = ref(savedModel || '')

// Watcher: guardar el modelo seleccionado cada vez que cambia
watch(
  selectedModel,
  (newValue) => {
    try {
      localStorage.setItem(STORAGE_KEY, newValue || '')
    } catch {
      // Ignorar errores de storage
    }
  }
)

// Modelos disponibles traídos de Ollama
const models = ref([])

// Estado de conexión con Ollama
const ollamaOk = ref(null) // null = verificando, true/false = disponible/no

// Historial y usuario
const messages = ref([])
const userInput = ref('')
const isLoading = ref(false)
const errorMessage = ref('')
const messagesBox = ref(null)
let abortController = null

const QUICK_PROMPTS = [
  '¿Qué modelo eres?',
  '¿Qué debo comprar urgente?',
  'Dame un resumen del inventario',
]

const statusLabel = computed(() => {
  if (ollamaOk.value === null) return 'Conectando con Ollama…'
  if (ollamaOk.value) return 'Ollama local conectado'
  return 'Ollama no disponible (inicia: ollama serve)'
})

const priceFmt = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

// Inventario en vivo: SE LEE SIEMPRE del array actual (props.products) antes
// de cada petición a la IA, sin caché ni snapshot previo: si el usuario agrega,
// edita o borra un producto, la siguiente pregunta ya refleja el cambio.
// Si length > 0, se inyecta la lista exacta con el total real, ya en el MISMO
// formato que se le pide al modelo responder (sin texto técnico).
// Si length === 0, NO se muestra "El inventario está vacío" en preguntas
// normales (el modelo responde basándose en su identidad); solo se inyecta el
// total 0 cuando la pregunta es un resumen/conteo/listado explícito
// (incluirVacio = true), donde el total exacto sí corresponde responder.
function inventoryContext(incluirVacio = false) {
  const total = props.products.length

  if (total > 0) {
    // Un producto por línea con \n reales (la burbuja usa white-space:
    // pre-line, así el listado numerado se ve en pantalla tal cual).
    const lines = props.products.map(
      (p, i) =>
        `${i + 1}. ${p.nombre} — ${p.categoria} | ${p.marca || 'sin marca'} | Bs ${priceFmt.format(p.precio)} | Stock: ${p.stock}`,
    )
    const low = props.suggestions.length
      ? `\n\nSugerencias de compra (stock bajo/agotado):\n${props.suggestions
          .map(
            (s) =>
              `- ${s.nombre} (${s.marca || 'sin marca'}) — Stock: ${s.stockActual} (sugerido comprar: ${s.cantidadSugerida})`,
          )
          .join('\n')}`
      : ''
    return `Resumen del inventario (${total} productos):\n${lines.join('\n')}${low}`
  }

  // Inventario vacío en una petición de resumen/conteo/listado: el total
  // exacto es 0 y debe responderse como tal (sin inventar productos).
  if (incluirVacio) {
    return 'Resumen del inventario (0 productos):\nNo hay productos registrados.'
  }

  // Pregunta normal con inventario vacío: cadena vacía para que el modelo NO
  // diga "El inventario está vacío: aún no hay productos registrados" solo.
  return ''
}

// Detecta preguntas que piden resumen, conteo o listado del inventario
// ("Dame un resumen del inventario", "¿cuántos productos hay?", "lista los
// nombres…", "¿qué hay en stock?"). En esos casos se responde de forma
// determinista: muestreo fijo, sin historial previo y reglas anti-invención.
function pideResumenConteoListado(texto) {
  const t = String(texto).toLowerCase()
  return /\b(resumen|resumir|resume|conteo|contad[oa]|contar|cu[aá]nt[oa]s?|listad[oa]|listar|lista|total|inventario|stock|hay|existen|tienes|disponibles|nombres|categor[ií]as)\b/.test(
    t,
  )
}

// Detecta preguntas de compra urgente ("¿Qué debo comprar urgente?",
// "¿hay productos agotados?", "¿qué reponer?"). En esos casos se lista en
// vivo SOLO lo que tiene stock === 0 o stock bajo (STOCK_BAJO), de forma
// determinista y sin presentación automática.
function pideCompraUrgente(texto) {
  const t = String(texto).toLowerCase()
  return /(qué|que)\s+(debo|puedo|necesito)\s+comprar|compra\s+urgente|comprar\s+urgente|productos\s+urgentes|urgente|stock\s+bajo|agotad|sin\s+stock|se\s+acab|reponer|reabastecer/.test(
    t,
  )
}

// Lista de compra urgente LEÍDA EN VIVO desde props.products (sin caché):
// productos con stock === 0 (agotados) o stock <= STOCK_BAJO. Agotados
// primero, después por stock ascendente, con la cantidad sugerida de compra.
// El bloque se inyecta YA en el formato de respuesta final: si N > 0 el
// modelo copia la lista; si N = 0 el propio bloque contiene la frase
// «No hay productos urgentes en stock.» (que así nunca aparece en el prompt
// cuando SÍ hay urgentes — evita que el modelo la responda por error).
function urgencyContext() {
  const bajos = props.products
    .filter((p) => p.stock === 0 || p.stock <= STOCK_BAJO)
    .sort((a, b) => a.stock - b.stock)

  if (!bajos.length) {
    return 'Compra urgente (0 productos):\nNo hay productos urgentes en stock.'
  }

  const lines = bajos.map(
    (p, i) =>
      `${i + 1}. ${p.nombre} — ${p.categoria} | ${p.marca || 'sin marca'} | Bs ${priceFmt.format(p.precio)} | Stock: ${p.stock} (sugerido comprar: ${Math.max(1, STOCK_OBJETIVO - p.stock)})`,
  )
  return `Compra urgente (${bajos.length} productos con stock agotado o bajo):\n${lines.join('\n')}`
}

// Detecta preguntas por la identidad del asistente ("¿Qué modelo eres?",
// "¿quién eres?", "¿cómo te llamas?", "¿qué IA eres?"). SOLO en esos casos
// se inyecta la presentación ("Soy <modelo>…") en el system prompt; en
// cualquier otra pregunta (resumen, conteo, charla normal) el modelo no
// debe presentarse ni mencionar su nombre.
function esPreguntaDeIdentidad(texto) {
  const t = String(texto).toLowerCase().trim()
  return (
    /(quién eres|quien eres|cómo te llamas|como te llamas|qué ia eres|que ia eres|qué eres\b|que eres\b|eres una ia|eres un bot|eres un modelo|tu nombre|cu[aá]l es tu nombre|cual es tu nombre|cu[aá]l es tu modelo|cual es tu modelo)/.test(t) ||
    /(qué modelo|que modelo)\s+(eres|usas|tienes|utilizas)/.test(t) ||
    // "¿Qué modelo es?" al final de la pregunta (no "¿qué modelo es el mejor?")
    /(qué modelo|que modelo)\s+es[\s?!.]*$/.test(t)
  )
}

// Instrucciones + identidad. `inventario`: bloque con el total exacto y la
// lista en vivo (ya en formato de respuesta). `determinista`: reglas duras de
// formato/contenido para resúmenes y conteos. `identidad`: incluye la
// presentación SOLO si el usuario preguntó quién es o qué modelo es.
function systemPrompt({ inventario = '', determinista = false, identidad = false, compraUrgente = false } = {}) {
  const id = selectedModel.value || 'qwen-coder-fabio:latest'

  // Presentación: únicamente cuando el usuario la pide.
  let identity = ''
  if (identidad) {
    identity =
      `Modelo en uso: ${id}. Si te preguntan «¿qué modelo eres?», ` +
      `«qué IA eres?», ` +
      `«quién eres?» o ` +
      `«cómo te llamas?», responde exactamente: «Soy ${id}, un modelo de IA local corriendo con Ollama en esta máquina.» ` +
      `Nunca digas ser GPT, ChatGPT, Claude, Gemini ni ningún otro modelo.\n\n`
  }

  let reglas =
    'Responde solo con los datos de la lista final; no inventes productos, precios ni marcas.\n'

  // Fuera de las preguntas de identidad: jamás presentarse ni mencionar el
  // modelo al inicio de la respuesta ("Soy fabio:latest…" está prohibido).
  if (!identidad) {
    reglas +=
      'No te presentes, no saludes y no menciones tu nombre de modelo al inicio de tus respuestas; ' +
      've directo al contenido pedido.\n'
  }

  if (determinista && compraUrgente) {
    reglas +=
      '\nREGLAS DE DETERMINISMO (compra urgente):\n' +
      '- Responde EXACTAMENTE copiando el bloque «Compra urgente» de abajo: es tu única fuente de datos.\n' +
      '- Un producto por línea numerado «1. Nombre — Categoría | Marca | Bs Precio | Stock: N (sugerido comprar: M)», ' +
      'con saltos de línea reales; lista TODOS los productos del bloque, ni más ni menos.\n' +
      '- No añadas presentaciones, saludos, texto técnico ni frases explicativas antes o después; no resumas ni cambies el bloque.\n'
  } else if (determinista) {
    reglas +=
      '\nREGLAS DE DETERMINISMO (resumen, conteo o listado):\n' +
      '- El total exacto es el número entre paréntesis del título «Resumen del inventario (N productos)»; úsalo tal cual, nunca lo recalcules de memoria.\n' +
      '- Para cualquier conteo, cuenta exactamente las líneas numeradas: cada línea es un solo producto.\n' +
      '- Nombra únicamente los productos de la lista, escribiendo cada nombre tal cual está escrito.\n' +
      '- Prohibido inventar productos, categorías, marcas, precios o cantidades que no estén en la lista.\n' +
      '- Si el total exacto es 0, responde solo que no hay productos registrados; no menciones cifras inventadas.\n' +
      '- Responde EXACTAMENTE con el formato del bloque «Resumen del inventario» de abajo, con saltos de línea reales ' +
      '(un producto por línea, numerado así: «1. Nombre — Categoría | Marca | Bs Precio | Stock: N»).\n' +
      '- Tu respuesta DEBE terminar con el bloque «Sugerencias de compra (stock bajo/agotado):» copiado ' +
      'literalmente del inventario, tras una línea en blanco; si el inventario no tiene ese bloque, no lo añadas.\n' +
      '- No añadas presentaciones, saludos, texto técnico ni frases explicativas antes, después o entre las líneas de la lista.\n'
  }

  return (
    'Eres «Fabio», asistente de IA local de una ferretería en Bolivia. Los precios están en bolivianos (Bs).\n' +
    identity +
    reglas +
    (inventario ? `\n${inventario}\n` : '') +
    '\nPara cualquier pregunta sin relación con productos, precios, stock o tu identidad, ' +
    'usa esa misma frase corta; no la cambies ni la expliques.'
  )
}

// Cargar modelos disponibles de Ollama
async function loadModels() {
  try {
    const res = await fetch('/ollama/api/tags')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    models.value = (data.models ?? []).map((m) => m.name)
    ollamaOk.value = models.value.length > 0

    // Seleccionar modelo preferido: primero el guardado en localStorage,
    // luego el propio del proyecto (qwen-coder-fabio), después fabio,
    // y por último el primero de la lista que coincida con qwen2/llama/phi
    let preferred = ''

    // 1. Intentar recuperar el modelo guardado en localStorage
    if (savedModel && models.value.includes(savedModel)) {
      preferred = savedModel
    }
    // 2. El modelo propio del proyecto
    if (!preferred) {
      preferred = models.value.find((m) => /^qwen-coder-fabio(:|$)/i.test(m)) ??
        ''
    }
    // 3. Modelo "fabio"
    if (!preferred) {
      preferred = models.value.find((m) => /^fabio(:|$)/i.test(m) || /qwen2\.5|llama|mistral|phi/i.test(m)) ??
        ''
    }
    // 4. Cualquier modelo de la lista
    if (!preferred && models.value.length > 0) {
      preferred = models.value[0]
    }

    selectedModel.value = preferred ? preferred : ''
    ollamaOk.value = models.value.length > 0

    if (!models.value.length) errorMessage.value = 'Ollama está activo pero no hay modelos instalados (prueba: ollama pull llama3.2).'
  } catch (err) {
    ollamaOk.value = false
    models.value = []
    selectedModel.value = savedModel || ''
    errorMessage.value = err.name === 'AbortError'
      ? 'Respuesta detenida.'
      : `No se pudo chatear con Ollama: ${err.message}. Revisa que el servicio esté corriendo (ollama serve).`
  }
}

// --- Utilidades del chat ---
// Lleva el scroll al final de la caja de mensajes (útil con streaming).
function scrollToBottom() {
  nextTick(() => {
    const el = messagesBox.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

// Envía una pregunta a Ollama vía /ollama/api/chat con streaming NDJSON.
// `preset` permite usar los chips de preguntas rápidas; sin texto se lee
// del campo de entrada del formulario.
async function send(preset) {
  const text = String(preset ?? userInput.value ?? '').trim()
  if (!text || isLoading.value) return
  if (!selectedModel.value) {
    errorMessage.value = 'Elige un modelo antes de enviar tu pregunta.'
    return
  }

  userInput.value = ''
  errorMessage.value = ''
  messages.value.push({ role: 'user', content: text })

  // ¿Pide compra urgente? → lista en vivo de stock 0 / bajo. ¿Pide resumen,
  // conteo o listado? → respuesta determinista con el inventario completo.
  const compraUrgente = pideCompraUrgente(text)
  const determinista = compraUrgente || pideResumenConteoListado(text)
  // ¿Pregunta por el modelo/identidad? → única forma de que aparezca la
  // presentación ("Soy <modelo>…"); en cualquier otra pregunta se omite.
  const identidad = esPreguntaDeIdentidad(text)

  // Contexto del sistema: identidad + inventario LEÍDO EN VIVO en este mismo
  // envío desde props.products (sin caché ni datos de turnos anteriores).
  // Compra urgente → solo stock === 0 o bajo; resumen/conteo → total exacto
  // (products.length) y cada producto con nombre, categoría, marca, precio y
  // stock. En resúmenes también se inyecta el total 0 si no hay productos.
  const context = systemPrompt({
    inventario: compraUrgente ? urgencyContext() : inventoryContext(determinista),
    determinista,
    identidad,
    compraUrgente,
  })

  // Sin historial previo en preguntas de resumen/conteo/lista: la respuesta
  // se calcula SOLO con el inventario en vivo + la pregunta actual, para que
  // nunca herede cifras de turnos anteriores (que ya pudieron quedar obsoletas).
  const chatMessages = determinista
    ? [{ role: 'user', content: text }]
    : messages.value.map((m) => ({ role: m.role, content: m.content }))

  isLoading.value = true
  scrollToBottom()

  abortController = new AbortController()

  try {
    const res = await fetch('/ollama/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: selectedModel.value,
        stream: true,
        // Determinismo total para resúmenes/conteos/listados: misma pregunta +
        // mismo inventario en vivo = misma respuesta. temperature 0 (greedy),
        // top_k 1 (solo el token más probable) y seed fijo eliminan la
        // variación aleatoria del muestreo.
        ...(determinista
          ? { options: { temperature: 0, top_k: 1, top_p: 1, seed: 42 } }
          : {}),
        messages: [{ role: 'system', content: context }, ...chatMessages],
      }),
      signal: abortController.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    if (!res.body) throw new Error('El navegador no soporta streaming de respuestas.')

    const reply = { role: 'assistant', content: '', thinking: '' }
    messages.value.push(reply)

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? '' // la última línea puede estar incompleta
      for (const line of lines) {
        if (!line.trim()) continue
        let chunk
        try {
          chunk = JSON.parse(line)
        } catch {
          continue // fragmento no JSON: se ignora
        }
        if (chunk.error) throw new Error(chunk.error)
        const msg = chunk.message ?? {}
        if (msg.content) reply.content += msg.content
        if (msg.thinking) reply.thinking = (reply.thinking || '') + msg.thinking
        scrollToBottom()
      }
    }

    // Si el modelo no devolvió nada, se retira el mensaje vacío.
    if (!reply.content && !reply.thinking) messages.value.pop()
  } catch (err) {
    if (err.name === 'AbortError') {
      errorMessage.value = 'Respuesta detenida.'
    } else {
      errorMessage.value = `No se pudo chatear con Ollama: ${err.message}. Revisa que el servicio esté corriendo (ollama serve).`
      const last = messages.value[messages.value.length - 1]
      if (last?.role === 'assistant' && !last.content && !last.thinking) {
        messages.value.pop()
      }
    }
  } finally {
    isLoading.value = false
    abortController = null
    scrollToBottom()
  }
}

// Detiene la respuesta en curso (aborta la petición en streaming).
function stop() {
  if (abortController) abortController.abort()
}

// Limpia todo el historial del chat y el mensaje de error.
function clearChat() {
  if (isLoading.value) stop()
  messages.value = []
  errorMessage.value = ''
  scrollToBottom()
}

// Al montar el componente se listan los modelos disponibles de Ollama.
onMounted(() => {
  loadModels()
})
</script>

<template>
<section class="ollama-chat" aria-labelledby="ollama-title">
  <div class="ollama-chat__header">
    <div class="ollama-chat__title">
      <span class="ollama-chat__badge" aria-hidden="true">Ollama local</span>
      <h3 id="ollama-title">Chat IA de la ferretería</h3>
    </div>
    <p class="ollama-chat__status" :class="{ 'is-off': ollamaOk === false }">
      <span class="ollama-chat__dot" aria-hidden="true"></span>{{ statusLabel }}
    </p>
  </div>

  <p class="ollama-chat__hint">
    Pregunta por el inventario real: el chat conoce tus productos, precios en Bs y el stock bajo.
  </p>

  <div class="ollama-chat__toolbar">
    <label class="ollama-chat__model">
      Modelo
      <select v-model="selectedModel" :disabled="!models.length || isLoading">
        <option v-if="!models.length" value="">Sin modelos</option>
        <option v-for="m in models" :key="m" :value="m">{{ m }}</option>
      </select>
    </label>
    <button type="button" class="btn btn--ghost btn--sm" :disabled="isLoading" @click="loadModels">
      Reconectar
    </button>
    <button
      type="button"
      class="btn btn--ghost btn--sm"
      :disabled="!messages.length || isLoading"
      @click="clearChat"
    >
      Limpiar chat
    </button>
  </div>

  <div class="ollama-chat__quick">
    <button
      v-for="q in QUICK_PROMPTS"
      :key="q"
      type="button"
      class="ollama-chip"
      :disabled="isLoading || !selectedModel"
      @click="send(q)"
    >
      {{ q }}
    </button>
  </div>

  <div ref="messagesBox" class="ollama-chat__messages" aria-live="polite">
    <p v-if="!messages.length" class="ollama-chat__empty">
      Todavía no hay mensajes. Escribe una pregunta o toca una sugerencia rápida.
    </p>
    <div
      v-for="(msg, i) in messages"
      :key="i"
      class="ollama-msg"
      :class="`ollama-msg--${msg.role}`"
    >
      <span class="ollama-msg__role">{{ msg.role === 'user' ? 'Tú' : 'Asistente IA' }}</span>
      <p class="ollama-msg__text">{{ msg.content || (msg.thinking ? 'Pensando…' : '…') }}</p>
      <details v-if="msg.thinking" class="ollama-msg__think">
        <summary>Razonamiento del modelo (en vivo)</summary>
        <p>{{ msg.thinking }}</p>
      </details>
    </div>
  </div>

  <p v-if="errorMessage" class="ollama-chat__error" role="alert">{{ errorMessage }}</p>

  <form class="ollama-chat__form" @submit.prevent="send()">
    <label for="ollama-input" class="sr-only">Escribe tu pregunta para el chat de Ollama</label>
    <input
      id="ollama-input"
      v-model="userInput"
      type="text"
      placeholder="Ej. ¿Qué tornillos hay y a qué precio…?"
      autocomplete="off"
      :disabled="isLoading"
    />
    <button v-if="isLoading" type="button" class="btn btn--danger" @click="stop">Detener</button>
    <button v-else type="submit" class="btn btn--primary" :disabled="!userInput.trim() || !selectedModel">
      Enviar
    </button>
  </form>
  </section>
</template>

<style scoped>
/* Burbuja del chat: respeta los \n de la respuesta (listado numerado,
   sugerencias, etc.). pre-line conserva los saltos de línea reales pero
   colapsa los espacios y hace el salto de línea normal del texto. */
.ollama-msg__text,
.ollama-msg__think p {
  white-space: pre-line;
}
</style>
