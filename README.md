# Inventario de Ferretería

Aplicación web de inventario para productos de ferretería (herramientas, pinturas, fijaciones, fontanería, electricidad, etc.) construida con **Vue 3 + Vite**, con **chat IA local con Ollama** e **IA local de sugerencias de compra**. Corre 100 % en **Linux Debian**.

- Los datos se guardan en `localStorage`: no necesita base de datos.
- Cuando un producto tiene stock bajo (≤ 3) sugiere comprar hasta completar 10 unidades; si el stock es 0, la prioridad es crítica.
- El chat IA lee el inventario **en vivo** en cada pregunta y responde con formato (resumen numerado con saltos de línea, lista de compra urgente con stock 0 o bajo).

## Características

- **Diseño moderno**: barra superior fija, tarjetas de producto en cuadrícula con imagen, KPIs y filtros de stock (Todos / Stock bajo / Agotados).
- **Modo oscuro y claro**: botón de sol/luna en la barra superior. La preferencia se guarda en `localStorage` y, la primera vez, sigue el tema del sistema.
- **Imágenes ligeras**: ilustraciones SVG propias (~1,5 KB cada una) en `src/assets/products/`, sin PNG pesados. Un producto nuevo usa una ilustración según su categoría; también admite una URL de imagen opcional en el formulario.
- **Tipografías auto-hospedadas**: Inter (texto) y Space Grotesk (títulos y cifras), solo subset latin (48 KB + 22 KB). Sin CDN, funciona sin internet.
- **Chat IA local** con Ollama, con contexto real del inventario y streaming de respuestas.

## Requisitos (Linux Debian)

- **Node.js LTS (≥ 20) y npm**:

```bash
sudo apt update && sudo apt install -y nodejs npm
```

- **Ollama** (opcional, solo para el chat IA):

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

- **Nginx** (opcional, solo para producción):

```bash
sudo apt install -y nginx
```

## Instalación de dependencias

```bash
npm install
```

## Ejecución en desarrollo (Vite — puerto 5173)

```bash
npm run dev
```

- Local: http://localhost:5173/
- Red (Debian 172.25.4.218): http://172.25.4.218:5173/

Vite escucha en `0.0.0.0` (`host` + `strictPort`), así que la IP de la máquina queda disponible para otros equipos de la red.

## Build

```bash
npm run build
```

Genera la carpeta `dist/` (excluida de git y de los ZIP por `.gitignore`).

## Despliegue en producción (Nginx — puerto 8080)

```bash
npm run build
sudo cp nginx.conf /etc/nginx/conf.d/inventario-ferreteria.conf
sudo nginx -t
sudo systemctl reload nginx
```

- Local: http://localhost:8080/
- Red (Debian 172.25.4.218): http://172.25.4.218:8080/

Si el firewall está activo, abre el puerto con `sudo ufw allow 8080/tcp`.

> `nginx.conf` incluye `location /ollama/` con `proxy_pass http://127.0.0.1:11434/` y `proxy_buffering off` (imprescindible para el streaming del chat). Sin ese bloque el chat IA no funcionaría en producción.

## Verificación de Ollama (puerto 11434)

```bash
ollama list
curl -s http://localhost:11434/api/tags
```

- `ollama list` debe mostrar el modelo **`qwen-coder-fabio:latest`**.
- El `curl` devuelve JSON con los modelos instalados (aparece `"name":"qwen-coder-fabio:latest"`).

Crear el modelo propio del proyecto desde el archivo `Modelfile`:

```bash
npm run ollama:create
```

El comando equivalente a mano es `ollama create qwen-coder-fabio -f Modelfile`.

Verificación completa:

```bash
npm run ollama:check
ollama run qwen-coder-fabio "¿Qué modelo eres?"
```

La app también funciona con el modelo `fabio:latest`; el chat preselecciona `qwen-coder-fabio:latest` si está disponible.

## Resumen de puertos y URLs

| Servicio | Comando | URL local | URL en red |
| --- | --- | --- | --- |
| Vite (desarrollo) | `npm run dev` | http://localhost:5173/ | http://172.25.4.218:5173/ |
| Nginx (producción) | `sudo systemctl reload nginx` | http://localhost:8080/ | http://172.25.4.218:8080/ |
| Ollama | `ollama serve` | http://localhost:11434/ | — |

## Estructura

- `src/composables/useProducts.js` — CRUD de productos, estado compartido (singleton), persistencia en localStorage, validación e **IA local** (`getPurchaseSuggestions`, `STOCK_BAJO`).
- `src/composables/productImages.js` — Resolución de imágenes: ilustraciones propias (`img:<clave>`) o URL externa.
- `src/components/ProductForm.vue` — Formulario de alta/edición (modal) con categorías de ferretería y campo opcional de imagen.
- `src/components/ProductList.vue` — Cuadrícula de tarjetas con imagen, badge de stock y acciones.
- `src/components/PurchaseSuggestions.vue` — Muestra las sugerencias de la IA local.
- `src/components/OllamaChat.vue` — Chat con Ollama local (streaming NDJSON, inventario en vivo, respuestas deterministas).
- `src/assets/products/*.svg` — Ilustraciones de productos (~1,5 KB cada una).
- `src/assets/hero.png` — Ilustración de la cabecera.
- `src/App.vue` — Layout, barra superior, KPIs, búsqueda, filtros, tema claro/oscuro y modal.
- `src/style.css` — Tokens de color (claro/oscuro), tipografías y todos los estilos.
- `Modelfile` — Definición del modelo `qwen-coder-fabio`.
- `vite.config.js` — Puerto 5173, `host: '0.0.0.0'` y proxy `/ollama` a `127.0.0.1:11434`.
- `nginx.conf` — Configuración de Nginx (puerto 8080 + proxy `/ollama` a `127.0.0.1:11434`).
