import { normalizar } from './catalogo.js'
import taladroSvg from '../assets/products/taladro.svg'
import martilloSvg from '../assets/products/martillo.svg'
import tornillosSvg from '../assets/products/tornillos.svg'
import pinturaSvg from '../assets/products/pintura.svg'
import llavesSvg from '../assets/products/llaves.svg'
import caja from '../assets/products/caja.svg'
import serruchoSvg from '../assets/products/serrucho.svg'
import candadoSvg from '../assets/products/candado.svg'
import focoSvg from '../assets/products/foco.svg'
import cintaSvg from '../assets/products/cinta.svg'

// Fotografías reales de los productos (Wikimedia Commons, licencia libre),
// recortadas a 640×480 y comprimidas: 11–60 KB cada una (~390 KB en total).
// Ocupan muy poco y no recargan la memoria.
import taladro from '../assets/products/photo-taladro.jpg'
import martillo from '../assets/products/photo-martillo.jpg'
import tornillos from '../assets/products/photo-tornillos.jpg'
import pintura from '../assets/products/photo-pintura.jpg'
import llaves from '../assets/products/photo-llaves.jpg'
import serrucho from '../assets/products/photo-serrucho.jpg'
import amoladora from '../assets/products/photo-amoladora.jpg'
import candado from '../assets/products/photo-candado.jpg'
import foco from '../assets/products/photo-foco.jpg'
import cinta from '../assets/products/photo-cinta.jpg'
import clavos from '../assets/products/photo-clavos.jpg'

// Ilustraciones propias del proyecto: SVG vectoriales de ~1,5 KB cada uno.
// Pesan casi nada, escalan nítidas y no dependen de fuentes de emoji del sistema.
// Quedan como respaldo si una foto no está disponible.
const ILLUSTRATIONS = {
  taladro: taladroSvg,
  martillo: martilloSvg,
  tornillos: tornillosSvg,
  pintura: pinturaSvg,
  llaves: llavesSvg,
  caja,
  serrucho: serruchoSvg,
  candado: candadoSvg,
  foco: focoSvg,
  cinta: cintaSvg,
}

// Fotos reales por clave: tienen prioridad sobre la ilustración.
const PHOTOS = {
  taladro,
  martillo,
  tornillos,
  pintura,
  llaves,
  serrucho,
  amoladora,
  candado,
  foco,
  cinta,
  clavos,
}

// Catálogo final: foto real si existe, si no, ilustración SVG.
const IMAGES = { ...ILLUSTRATIONS, ...PHOTOS }

// Respaldo universal: se usa cuando un producto no trae imagen y su categoría
// no tiene imagen propia.
export const DEFAULT_IMAGE = ILLUSTRATIONS.caja

// Categoría → imagen, para productos nuevos sin imagen propia.
// El texto se compara sin acentos ni mayúsculas (ver normalizar).
const BY_CATEGORY = [
  ['herramientas electricas', 'taladro'],
  ['ilumin', 'foco'],
  ['electric', 'cinta'],
  ['manual', 'martillo'],
  ['fijacion', 'tornillos'],
  ['tornillo', 'tornillos'],
  ['pintura', 'pintura'],
  ['seguridad', 'candado'],
  ['fontaner', 'llaves'],
  ['llave', 'llaves'],
  ['jardin', 'martillo'],
  ['corte', 'amoladora'],
  ['madera', 'serrucho'],
]

// Palabras del nombre → clave de imagen: si el producto no trae imagen, la
// foto se deduce sola primero por el nombre y luego por la categoría.
const BY_NAME = [
  ['amoladora', 'amoladora'],
  ['esmeril', 'amoladora'],
  ['taladro', 'taladro'],
  ['perforador', 'taladro'],
  ['atornillador', 'taladro'],
  ['martillo', 'martillo'],
  ['demolicion', 'martillo'],
  ['serrucho', 'serrucho'],
  ['sierra', 'serrucho'],
  ['tornillo', 'tornillos'],
  ['clavo', 'clavos'],
  ['pintura', 'pintura'],
  ['barniz', 'pintura'],
  ['rodillo', 'pintura'],
  ['pincel', 'pintura'],
  // Candado/cerradura antes que "llave": un candado "con 2 llaves" debe
  // mostrar el candado, no la foto de llaves.
  ['candado', 'candado'],
  ['cerradura', 'candado'],
  ['llave', 'llaves'],
  ['foco', 'foco'],
  ['lampara', 'foco'],
  ['bombilla', 'foco'],
  ['cinta', 'cinta'],
  // Lubricantes: se resuelven por el nombre para que nunca hereden la imagen
  // de otra categoría (p. ej. un taladro) si la categoría quedó desactualizada.
  ['grasa', 'caja'],
  ['lubricante', 'caja'],
  ['wd-40', 'caja'],
  ['aceite', 'caja'],
  ['desengrasante', 'caja'],
]

function keyForCategory(categoria) {
  const key = normalizar(categoria)
  const hit = BY_CATEGORY.find(([palabra]) => key.includes(palabra))
  return hit ? hit[1] : 'caja'
}

function keyForName(nombre) {
  const texto = normalizar(nombre)
  if (!texto) return null
  const hit = BY_NAME.find(([palabra]) => texto.includes(palabra))
  return hit ? hit[1] : null
}

/**
 * Resuelve la imagen de un producto (siempre hay una):
 * 1. `img:<clave>` o `https://…` → lo que traiga el producto, salvo que
 *    contradiga lo que dice el nombre (p. ej. un `img:taladro` heredado en un
 *    producto que ahora se llama "Grasa multiusos 400 g": manda el nombre);
 * 2. por el nombre                → foto afín a lo que dice el nombre
 * 3. por categoría                → imagen afín a la categoría
 * 4. caja genérica                → respaldo universal
 *
 * La marca nunca interviene: la imagen sale del producto (su nombre o su
 * campo `imagen`) o, en su defecto, de su categoría.
 */
export function resolveProductImage(product) {
  const raw = String(product?.imagen ?? '').trim()
  const porNombre = keyForName(product?.nombre)

  if (raw) {
    if (raw.startsWith('img:')) {
      const clave = raw.slice(4)
      const propia = IMAGES[clave]
      // Si el nombre resuelve otra imagen distinta, no se usa la heredada.
      const contradice = porNombre && IMAGES[porNombre] && porNombre !== clave
      if (propia && !contradice) return propia
    } else {
      return raw
    }
  }

  if (porNombre && IMAGES[porNombre]) return IMAGES[porNombre]

  return IMAGES[keyForCategory(product?.categoria)] ?? DEFAULT_IMAGE
}

/** true si la imagen resuelta es una foto (JPEG), no una ilustración SVG. */
export function isPhotoImage(src) {
  return /\.(jpe?g|png|webp)(\?|#|$)/i.test(String(src ?? ''))
}
