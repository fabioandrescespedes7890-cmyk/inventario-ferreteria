// Catálogo de ferretería: listas y reglas para validar y autocompletar los
// datos de un producto (nombre, categoría y marca) al agregar o editarlo.
//
// Basado en el mundo real:
//  - departamentos de una ferretería (fasteners, herramientas, pintura,
//    plomería, electricidad, jardinería… según "Hardware store" en Wikipedia);
//  - fabricantes de herramientas (tabla de marcas de "Power tool" en Wikipedia);
//  - nombres y modelos reales de productos del mercado (Bosch, Makita, DeWalt,
//    Milwaukee, Bahco, Knipex, Fischer, Philips, Tigre, Viacha…).
//
// Se compara siempre en minúsculas y sin acentos (ver normalizar).

export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

// ---------------------------------------------------------------------------
// Categorías (departamentos reales de una ferretería)
// ---------------------------------------------------------------------------

export const CATEGORIAS = [
  'Abrasivos y corte',
  'Adhesivos y selladores',
  'Construcción',
  'Electricidad',
  'Fijaciones',
  'Fontanería',
  'Herramientas eléctricas',
  'Herramientas manuales',
  'Iluminación',
  'Lubricantes',
  'Pinturas',
  'Seguridad',
  'Soldadura',
]

// Reglas para deducir la categoría a partir del nombre, cuando el nombre no
// está en el catálogo exacto. Van en este orden: la primera coincidencia gana
// (por eso "Herramientas eléctricas" va antes que "Herramientas manuales").
const REGLAS_CATEGORIA = [
  [
    'Herramientas eléctricas',
    [
      'taladro',
      'amoladora',
      'lijadora',
      'pulidora',
      'sierra circular',
      'sierra caladora',
      'caladora',
      'router',
      'fresadora',
      'atornillador',
      'destornillador electrico',
      'perforador',
      'demolicion',
      'multiherramienta',
      'torno',
    ],
  ],
  [
    'Soldadura',
    ['soldadura', 'soldador', 'electrodo', 'alambre mig', 'varilla de soldadura'],
  ],
  [
    'Abrasivos y corte',
    ['esmeril', 'disco de corte', 'disco de esmeril', 'disco diamantado', 'abrasivo', 'lija al agua', 'papel de lija'],
  ],
  [
    'Fijaciones',
    [
      'tornillo',
      'clavo',
      'tuerca',
      'arandela',
      'tarugo',
      'abrazadera',
      'grampa',
      'fijacion',
      'ancla',
    ],
  ],
  [
    'Pinturas',
    ['pintura', 'latex', 'esmalte', 'barniz', 'imprimacion', 'impregnador', 'rodillo', 'pincel', 'enmascarar'],
  ],
  ['Iluminación', ['tubo led', 'panel led', 'foco', 'lampara', 'luminaria', 'bombilla', 'aplique', 'led']],
  [
    'Electricidad',
    [
      'cinta aisladora',
      'cable',
      'enchufe',
      'tomacorriente',
      'disyuntor',
      'termomagnetica',
      'llave termica',
      'llave de luz',
      'conector',
      'fusible',
      'llave electrica',
    ],
  ],
  [
    'Seguridad',
    [
      'casco',
      'guante',
      'lentes',
      'chaleco',
      'arnes',
      'candado',
      'cerradura',
      'alarma',
      'auditivo',
      'mascarilla',
    ],
  ],
  [
    'Fontanería',
    ['griferia', 'llave de paso', 'canilla', 'sifon', 'flexible', 'tubo pvc', 'codo pvc', 'teflon', 'inodoro', 'tanque'],
  ],
  [
    'Adhesivos y selladores',
    ['adhesivo', 'silicona', 'cianoacrilato', 'pegamento', 'sellador', 'masilla', 'sika', 'cemento contacto'],
  ],
  [
    'Herramientas manuales',
    [
      'martillo',
      'serrucho',
      'sierra de mano',
      'sierra',
      'llave',
      'destornillador',
      'pinza',
      'alicate',
      'escuadra',
      'nivel',
      'formon',
      'gubia',
      'mazo',
      'maza',
    ],
  ],
  ['Lubricantes', ['lubricante', 'wd-40', 'wd40', 'aceite', 'grasa', 'desengrasante']],
  ['Construcción', ['cemento', 'block', 'ladrillo', 'arena', 'cal hidratada', 'yeso', 'adobe', 'concreto']],
]

// ---------------------------------------------------------------------------
// Marcas (reales, del mercado internacional y latinoamericano)
// ---------------------------------------------------------------------------

export const MARCAS_CONOCIDAS = [
  '3M',
  'ABB',
  'AEG',
  'Bahco',
  'Black & Decker',
  'Bosch',
  'Condor',
  'Craftsman',
  'DeWalt',
  'Dremel',
  'Eaton',
  'Einhell',
  'Facom',
  'Fischer',
  'FV',
  'Gedore',
  'General Electric',
  'Hilti',
  'Holcim',
  'Irwin',
  'Knipex',
  'Legrand',
  'Loctite',
  'Makita',
  'Metabo',
  'Milwaukee',
  'Osram',
  'Philips',
  'Pretul',
  'Ryobi',
  'Schneider Electric',
  'Sherwin-Williams',
  'Siemens',
  'Sika',
  'Skil',
  'Stanley',
  'Tigre',
  'Tramontina',
  'Truper',
  'Viacha',
  'WD-40',
  'Worx',
  'Würth',
]

// ---------------------------------------------------------------------------
// Catálogo de productos exactos (nombre real → categoría + marca),
// ordenado de la A a la Z por nombre.
// ---------------------------------------------------------------------------

export const PRODUCTOS = [
  { nombre: 'Adhesivo de cianoacrilato 50 g', categoria: 'Adhesivos y selladores', marca: '' },
  { nombre: 'Amoladora angular 4.5" 900W', categoria: 'Herramientas eléctricas', marca: 'Makita' },
  { nombre: 'Amoladora angular Bosch GWS 750-100', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Amoladora angular DeWalt DCG405N 18 V', categoria: 'Herramientas eléctricas', marca: 'DeWalt' },
  { nombre: 'Amoladora angular Makita GA9050 900 W', categoria: 'Herramientas eléctricas', marca: 'Makita' },
  { nombre: 'Amoladora angular Metabo WEV 15-125', categoria: 'Herramientas eléctricas', marca: 'Metabo' },
  { nombre: 'Aplique de pared LED 12 W', categoria: 'Iluminación', marca: '' },
  { nombre: 'Arandela plana 8 mm galvanizada', categoria: 'Fijaciones', marca: '' },
  { nombre: 'Atornillador inalámbrico DeWalt DCF887N 18 V', categoria: 'Herramientas eléctricas', marca: 'DeWalt' },
  { nombre: 'Atornillador inalámbrico Makita DTD153Z 18 V', categoria: 'Herramientas eléctricas', marca: 'Makita' },
  { nombre: 'Cable calibre 14 AWG (rollo 100 m)', categoria: 'Electricidad', marca: '' },
  { nombre: 'Cable de extensión 10 m', categoria: 'Electricidad', marca: '' },
  { nombre: 'Cable THW calibre 12 AWG (rollo 100 m)', categoria: 'Electricidad', marca: '' },
  { nombre: 'Candado acero 50mm con 2 llaves', categoria: 'Seguridad', marca: 'Pretul' },
  { nombre: 'Casco de seguridad blanco', categoria: 'Seguridad', marca: '' },
  { nombre: 'Chaleco reflectivo alta visibilidad', categoria: 'Seguridad', marca: '' },
  { nombre: 'Cinta aisladora negra (rollo)', categoria: 'Electricidad', marca: '' },
  { nombre: 'Cinta de enmascarar 48 mm', categoria: 'Pinturas', marca: '' },
  { nombre: 'Cinta de teflón 12 mm', categoria: 'Fontanería', marca: '' },
  { nombre: 'Clavo espiral 3 pulgadas', categoria: 'Fijaciones', marca: '' },
  { nombre: 'Clavo para madera 2 pulgadas (1 lb)', categoria: 'Fijaciones', marca: '' },
  { nombre: 'Clavos punta par 2" (1 kg)', categoria: 'Fijaciones', marca: 'Pretul' },
  { nombre: 'Codo PVC 90° ½ pulgada', categoria: 'Fontanería', marca: '' },
  { nombre: 'Disco de corte para metal 7"', categoria: 'Abrasivos y corte', marca: '' },
  { nombre: 'Disco de esmeril 7"', categoria: 'Abrasivos y corte', marca: '' },
  { nombre: 'Disco diamantado para concreto 7"', categoria: 'Abrasivos y corte', marca: '' },
  { nombre: 'Disyuntor termomagnético 20 A', categoria: 'Electricidad', marca: '' },
  { nombre: 'Escuadra de carpintero Truper 300 mm', categoria: 'Herramientas manuales', marca: 'Truper' },
  { nombre: 'Esmalte sintético blanco 1 galón', categoria: 'Pinturas', marca: '' },
  { nombre: 'Flexible de conexión 60 cm', categoria: 'Fontanería', marca: '' },
  { nombre: 'Foco LED 9W luz blanca', categoria: 'Iluminación', marca: 'Philips' },
  { nombre: 'Foco LED Osram 7 W E27', categoria: 'Iluminación', marca: 'Osram' },
  { nombre: 'Fresadora Bosch GKF 600', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Grasa multiusos 400 g', categoria: 'Lubricantes', marca: '' },
  { nombre: 'Grifería monomando FV', categoria: 'Fontanería', marca: 'FV' },
  { nombre: 'Guantes de nitrilo (par)', categoria: 'Seguridad', marca: '' },
  { nombre: 'Impregnador para madera Sherwin-Williams 1 galón', categoria: 'Pinturas', marca: 'Sherwin-Williams' },
  { nombre: 'Juego de destornilladores Stanley 6 piezas', categoria: 'Herramientas manuales', marca: 'Stanley' },
  { nombre: 'Juego de llaves combinadas Bahco 12 piezas', categoria: 'Herramientas manuales', marca: 'Bahco' },
  { nombre: 'Juego de llaves fijas 8-19mm (12 piezas)', categoria: 'Herramientas manuales', marca: 'Bahco' },
  { nombre: 'Lentes de seguridad 3M', categoria: 'Seguridad', marca: '3M' },
  { nombre: 'Lija al agua P220', categoria: 'Abrasivos y corte', marca: '' },
  { nombre: 'Lijadora excéntrica Bosch GEX 125-1 AE', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Llave ajustable Bahco 2150-150', categoria: 'Herramientas manuales', marca: 'Bahco' },
  { nombre: 'Llave de luz Legrand', categoria: 'Electricidad', marca: 'Legrand' },
  { nombre: 'Llave de paso de bola ½ pulgada', categoria: 'Fontanería', marca: '' },
  { nombre: 'Llave térmica bipolar 32 A', categoria: 'Electricidad', marca: '' },
  { nombre: 'Martillo de carpintero 16oz', categoria: 'Herramientas manuales', marca: 'Stanley' },
  { nombre: 'Martillo de uña Truper 20 oz', categoria: 'Herramientas manuales', marca: 'Truper' },
  { nombre: 'Martillo demolición Hilti TE 30', categoria: 'Herramientas eléctricas', marca: 'Hilti' },
  { nombre: 'Martillo perforador Bosch GBH 2-28 F', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Masilla poliéster para madera', categoria: 'Adhesivos y selladores', marca: '' },
  { nombre: 'Mazo de goma Truper 450 g', categoria: 'Herramientas manuales', marca: 'Truper' },
  { nombre: 'Nivel de burbuja Stanley FatMax 60 cm', categoria: 'Herramientas manuales', marca: 'Stanley' },
  { nombre: 'Panel LED 60 x 60 cm 18 W', categoria: 'Iluminación', marca: '' },
  { nombre: 'Pegamento de contacto 250 ml', categoria: 'Adhesivos y selladores', marca: '' },
  { nombre: 'Pincel cerda blanca No. 20', categoria: 'Pinturas', marca: '' },
  { nombre: 'Pintura látex exterior 1 galón', categoria: 'Pinturas', marca: '' },
  { nombre: 'Pintura látex interior 1 galón', categoria: 'Pinturas', marca: '' },
  { nombre: 'Pintura látex mate blanco 1 galón', categoria: 'Pinturas', marca: '' },
  { nombre: 'Pinza universal Knipex Cobra 180 mm', categoria: 'Herramientas manuales', marca: 'Knipex' },
  { nombre: 'Rodillo anti-goteo 22 cm', categoria: 'Pinturas', marca: '' },
  { nombre: 'Sellador acrílico blanco 300 ml', categoria: 'Adhesivos y selladores', marca: '' },
  { nombre: 'Serrucho de mano 500mm', categoria: 'Herramientas manuales', marca: '' },
  { nombre: 'Serrucho de mano Bahco 250-12-5', categoria: 'Herramientas manuales', marca: 'Bahco' },
  { nombre: 'Sierra caladora Bosch GST 150 CE', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Sierra circular Bosch GKS 150', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Sierra circular Makita HS7601 1100 W', categoria: 'Herramientas eléctricas', marca: 'Makita' },
  { nombre: 'Sierra de mano para metales Bahco 300 mm', categoria: 'Herramientas manuales', marca: 'Bahco' },
  { nombre: 'Sifón para lavadero', categoria: 'Fontanería', marca: '' },
  { nombre: 'Silicona neutra blanca 300 ml', categoria: 'Adhesivos y selladores', marca: 'Sika' },
  { nombre: 'Taladro inalámbrico DeWalt DCD796D2 18 V', categoria: 'Herramientas eléctricas', marca: 'DeWalt' },
  { nombre: 'Taladro inalámbrico Makita HP480DWAE 18 V', categoria: 'Herramientas eléctricas', marca: 'Makita' },
  { nombre: 'Taladro inalámbrico Milwaukee M18 FPD2 18 V', categoria: 'Herramientas eléctricas', marca: 'Milwaukee' },
  { nombre: 'Taladro percutor 13mm 750W', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Taladro percutor Bosch GSB 13 RE 600 W', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Taladro percutor Bosch PSB 1000 RE 1000 W', categoria: 'Herramientas eléctricas', marca: 'Bosch' },
  { nombre: 'Tarugo de expansión Fischer UX 8 x 40 mm', categoria: 'Fijaciones', marca: 'Fischer' },
  { nombre: 'Tomacorriente doble Schneider', categoria: 'Electricidad', marca: 'Schneider Electric' },
  { nombre: 'Tornillos autorroscantes 6x50mm (caja 100 uds)', categoria: 'Fijaciones', marca: 'Fischer' },
  { nombre: 'Tubo LED Philips T8 18 W 1.2 m', categoria: 'Iluminación', marca: 'Philips' },
  { nombre: 'Tubo PVC Tigre 40 mm (barra 6 m)', categoria: 'Fontanería', marca: 'Tigre' },
  { nombre: 'Tuerca hexagonal 8 mm galvanizada', categoria: 'Fijaciones', marca: '' },
  { nombre: 'WD-40 multiusos 400 ml', categoria: 'Lubricantes', marca: 'WD-40' },
]

// Índice rápido por nombre normalizado (para buscar coincidencias exactas).
const INDICE_PRODUCTOS = new Map(PRODUCTOS.map((p) => [normalizar(p.nombre), p]))

/** Entrada exacta del catálogo para ese nombre, o null. */
export function buscarProducto(nombre) {
  const clave = normalizar(nombre)
  if (!clave) return null
  return INDICE_PRODUCTOS.get(clave) ?? null
}

// ---------------------------------------------------------------------------
// Inferencias y validaciones
// ---------------------------------------------------------------------------

/** Categoría del producto: primero el catálogo exacto, luego las reglas. */
export function inferirCategoria(nombre) {
  const exacto = buscarProducto(nombre)
  if (exacto?.categoria) return exacto.categoria

  const texto = normalizar(nombre)
  if (!texto) return ''
  const hit = REGLAS_CATEGORIA.find(([, palabras]) =>
    palabras.some((palabra) => texto.includes(palabra)),
  )
  return hit ? hit[0] : ''
}

/** Marca del producto: primero el catálogo exacto, luego la escrita en el nombre. */
export function inferirMarca(nombre) {
  const exacto = buscarProducto(nombre)
  if (exacto?.marca) return exacto.marca

  const texto = normalizar(nombre)
  if (!texto) return ''
  const hit = MARCAS_CONOCIDAS.find((marca) => contieneMarca(texto, marca))
  return hit ?? ''
}

/** true si la marca está en la lista de marcas de la ferretería. */
export function esMarcaConocida(marca) {
  const texto = normalizar(marca)
  if (!texto) return false
  return MARCAS_CONOCIDAS.some((conocida) => normalizar(conocida) === texto)
}

/**
 * Marca conocida escrita en el propio nombre del producto (o '' si no hay).
 * A diferencia de inferirMarca, NO consulta el catálogo: solo mira el texto,
 * para poder exigir que la marca elegida coincida exactamente con la del
 * nombre (p. ej. "…Bosch" exige Bosch).
 */
export function marcaEnNombre(nombre) {
  const texto = normalizar(nombre)
  if (!texto) return ''
  const hit = MARCAS_CONOCIDAS.find((marca) => contieneMarca(texto, marca))
  return hit ?? ''
}

// ---------------------------------------------------------------------------
// Marcas por rubro: qué marcas tienen sentido en cada categoría, para
// prohibir mezclar rubros (p. ej. no permitir "Viacha" o "Tigre" en un
// martillo). Cada categoría lista grupos de marcas (ver GRUPOS_MARCA) o una
// marca suelta.
// ---------------------------------------------------------------------------

const GRUPOS_MARCA = {
  herramientas: [
    'AEG', 'Bahco', 'Black & Decker', 'Bosch', 'Craftsman', 'DeWalt', 'Dremel',
    'Einhell', 'Facom', 'Gedore', 'Hilti', 'Irwin', 'Knipex', 'Makita', 'Metabo',
    'Milwaukee', 'Ryobi', 'Skil', 'Stanley', 'Tramontina', 'Truper', 'Worx',
    'Würth',
  ],
  electricidad: [
    'ABB', 'Eaton', 'General Electric', 'Legrand', 'Schneider Electric',
    'Siemens',
  ],
  pinturas: ['Sherwin-Williams'],
  iluminacion: ['Osram', 'Philips'],
  fontaneria: ['Condor', 'FV', 'Tigre'],
  construccion: ['Holcim', 'Viacha'],
  adhesivos: ['3M', 'Loctite', 'Sika'],
  seguridad: ['3M', 'Pretul'],
  fijaciones: ['Fischer', 'Pretul', 'Würth'],
  lubricantes: ['WD-40'],
}

const MARCAS_POR_CATEGORIA = {
  'Abrasivos y corte': ['herramientas', '3M'],
  'Adhesivos y selladores': ['adhesivos'],
  'Construcción': ['construccion'],
  'Electricidad': ['electricidad'],
  'Fijaciones': ['fijaciones', 'herramientas'],
  'Fontanería': ['fontaneria'],
  'Herramientas eléctricas': ['herramientas'],
  'Herramientas manuales': ['herramientas'],
  'Iluminación': ['iluminacion'],
  'Lubricantes': ['lubricantes'],
  'Pinturas': ['pinturas'],
  'Seguridad': ['seguridad'],
  'Soldadura': ['herramientas'],
}

/**
 * true si la marca puede usarse en esa categoría (mismo rubro).
 * Si la categoría está vacía o no pertenece a la lista, no se juzga.
 */
export function marcaPerteneceACategoria(marca, categoria) {
  const texto = normalizar(marca)
  if (!texto) return true
  const permitidas = MARCAS_POR_CATEGORIA[categoria]
  if (!permitidas) return true
  const lista = permitidas.flatMap((entrada) => GRUPOS_MARCA[entrada] ?? [entrada])
  return lista.some((conocida) => normalizar(conocida) === texto)
}

/**
 * Rubro(s) al que(s) pertenece una marca (categorías donde tiene sentido).
 * Sirve para explicar el error: «Viacha» es del rubro «Construcción».
 */
export function rubrosDeMarca(marca) {
  const texto = normalizar(marca)
  if (!texto) return []
  return Object.entries(MARCAS_POR_CATEGORIA)
    .filter(([, entradas]) =>
      entradas
        .flatMap((entrada) => GRUPOS_MARCA[entrada] ?? [entrada])
        .some((conocida) => normalizar(conocida) === texto),
    )
    .map(([categoria]) => categoria)
}

/**
 * Marcas válidas recomendadas para una categoría: las que ya se usan en el
 * catálogo de productos de ese rubro; si no hay, las del rubro. Máx. 3, en
 * orden alfabético (para el mensaje «Otras opciones en el catálogo: …»).
 */
export function marcasSugeridas(categoria, excluir = '') {
  const excluirNormalizado = normalizar(excluir)
  const misma = (marca) => normalizar(marca) !== excluirNormalizado
  const orden = (a, b) => a.localeCompare(b, 'es')

  // Primero las marcas que ya se usan en el catálogo de ese rubro…
  const usadas = [
    ...new Set(
      PRODUCTOS.filter((p) => p.categoria === categoria && p.marca).map((p) => p.marca),
    ),
  ]
    .filter(misma)
    .sort(orden)
  if (usadas.length) return usadas.slice(0, 3)

  // …y si el catálogo no tiene, las que el rubro admite.
  const delRubro = MARCAS_POR_CATEGORIA[categoria] ?? []
  return delRubro
    .flatMap((entrada) => GRUPOS_MARCA[entrada] ?? [entrada])
    .filter(misma)
    .sort(orden)
    .slice(0, 3)
}

function escaparRegExp(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * true si el texto contiene la marca como una palabra completa.
 * Evita falsos positivos como "3M" dentro de "13mm".
 */
function contieneMarca(texto, marca) {
  const marcaNormalizada = normalizar(marca)
  if (!marcaNormalizada) return false
  const patron = new RegExp(
    `(^|[^a-z0-9])${escaparRegExp(marcaNormalizada)}($|[^a-z0-9])`,
    'i',
  )
  return patron.test(texto)
}

// Palabras clave de productos que vende una ferretería: si el nombre contiene
// alguna (y no es una coincidencia exacta del catálogo), se considera
// reconocido.
const CLAVES_PRODUCTO = [
  'taladro',
  'amoladora',
  'esmeril',
  'lijadora',
  'pulidora',
  'sierra',
  'router',
  'fresadora',
  'atornillador',
  'destornillador',
  'perforador',
  'demolicion',
  'multiherramienta',
  'torno',
  'martillo',
  'serrucho',
  'llave',
  'pinza',
  'alicate',
  'escuadra',
  'nivel',
  'formon',
  'gubia',
  'mazo',
  'maza',
  'tornillo',
  'clavo',
  'tuerca',
  'arandela',
  'tarugo',
  'abrazadera',
  'grampa',
  'pintura',
  'esmalte',
  'barniz',
  'imprimacion',
  'rodillo',
  'pincel',
  'enmascarar',
  'foco',
  'lampara',
  'luminaria',
  'bombilla',
  'aplique',
  'cable',
  'enchufe',
  'tomacorriente',
  'disyuntor',
  'termomagnetica',
  'conector',
  'fusible',
  'cinta',
  'candado',
  'cerradura',
  'casco',
  'guante',
  'lentes',
  'chaleco',
  'arnes',
  'alarma',
  'griferia',
  'canilla',
  'sifon',
  'flexible',
  'tubo',
  'teflon',
  'inodoro',
  'adhesivo',
  'silicona',
  'cianoacrilato',
  'pegamento',
  'sellador',
  'masilla',
  'soldadura',
  'soldador',
  'electrodo',
  'disco',
  'lija',
  'lubricante',
  'wd-40',
  'grasa',

]

/** true si el nombre corresponde a un producto reconocido por el catálogo. */
export function nombreReconocido(nombre) {
  if (buscarProducto(nombre)) return true
  const texto = normalizar(nombre)
  if (!texto) return false
  return CLAVES_PRODUCTO.some((clave) => texto.includes(clave))
}
