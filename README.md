# Inventario de Ferretería

Aplicación web de inventario para productos de ferretería (herramientas, pinturas, fijaciones, fontanería, electricidad, etc.), creada a partir del proyecto **inventario-computacion** y adaptada al dominio de ferretería.

Incluye **IA local** de sugerencias de compra (100 % en el navegador, sin red ni modelos externos): cuando un producto tiene stock bajo (≤ 3), sugiere comprar hasta completar 10 unidades; si el stock es 0, la prioridad es crítica.

Los datos se guardan en `localStorage`, por lo que la app funciona por completo sin servidor de base de datos.

## Características

- **Diseño moderno**: barra superior fija, tarjetas de producto en cuadrícula con imagen, KPIs y filtros de stock (Todos / Stock bajo / Agotados).
- **Modo oscuro y claro**: botón de sol/luna en la barra superior. La preferencia se guarda en `localStorage` y, la primera vez, sigue el tema del sistema.
- **Imágenes ligeras**: ilustraciones SVG propias (~1,5 KB cada una) en `src/assets/products/`, sin PNG pesados. Un producto nuevo usa una ilustración según su categoría; también admite una URL de imagen opcional en el formulario.
- **Tipografías auto-hospedadas**: Inter (texto) y Space Grotesk (títulos y cifras), solo subset latin (48 KB + 22 KB). Sin CDN, funciona sin internet.
- **Chat IA local** con Ollama, con contexto real del inventario y streaming de respuestas.

## Puertos

| Entorno | Comando | Puerto | Acceso |
| --- | --- | --- | --- |
| Desarrollo (Vite) | `npm run dev` | **5173** | `http://localhost:5173` o `http://<IP>:5173` |
| Preview del build | `npm run preview` | **5173** | `http://localhost:5173` |
| Producción (NGINX) | ver más abajo | **8080** | `http://localhost:8080` |

Vite escucha en `0.0.0.0` (`host` + `strictPort`), así que también es accesible desde otros dispositivos de la red.

## Desarrollo

```bash
npm install
npm run dev
```

Abre http://localhost:5173

## Build y preview

```bash
npm run build
npm run preview
```

El build actual pesa ~240 KB en total (`dist/`).

## Modelo de IA local (`qwen-coder-fabio`)

El proyecto incluye su propio modelo de Ollama definido en el archivo `Modelfile` (base `qwen2.5-coder:1.5b`, con system prompt de asistente de ferretería en bolivianos e **identidad propia**: responde «Soy qwen-coder-fabio:latest, un modelo de IA local corriendo con Ollama…» cuando se le pregunta qué modelo es).

```bash
npm run ollama:create   # ollama create qwen-coder-fabio -f Modelfile
npm run ollama:check    # ollama list && ollama ps
npm run ollama:run      # ollama run qwen-coder-fabio "¿Qué modelo eres?"
```

Verificación:

- `ollama list` → aparece `qwen-coder-fabio:latest`.
- `ollama ps` → lo muestra cargado en memoria **después** de usarlo (`npm run ollama:run` o una consulta del chat); Ollama lo descarga solo a los ~5 minutos de inactividad, vuelve a aparecer con la siguiente consulta.
- `ollama run qwen-coder-fabio "¿Qué modelo eres?"` → responde que es `qwen-coder-fabio:latest`.
- El chat de la app (`OllamaChat.vue`) preselecciona este modelo automáticamente.

### Nota: CPU forzado en Windows (driver NVIDIA antiguo)

Ollama ≥ 0.40 usa un backend CUDA que exige driver NVIDIA ≥ 575 (CUDA 12.9+). Si al ejecutar aparece
`CUDA error: the provided PTX was compiled with an unsupported toolchain`, todos los modelos fallan.
En esta PC (driver 566.14 / CUDA 12.7) se fuerza la CPU con la variable de entorno de usuario:

```powershell
[Environment]::SetEnvironmentVariable('OLLAMA_LLM_LIBRARY', 'cpu', 'User')
```

Con eso el chat funciona siempre (también tras reiniciar); para volver a la GPU, actualiza el driver
NVIDIA a la rama 580+ y borra la variable.

## NGINX (puerto 8080)

Para servir la app con NGINX en producción:

1. Buildea el proyecto: `npm run build`
2. Copia `nginx.conf` a `/etc/nginx/conf.d/inventario-ferreteria.conf`
3. Ajusta la ruta `root` a la carpeta `dist` de este proyecto
4. Valida y recarga: `sudo nginx -t && sudo systemctl reload nginx`
5. Abre el puerto 8080 en el firewall si aplica (ej. `sudo ufw allow 8080/tcp`)

Acceso: http://localhost:8080 o http://<IP-de-la-PC>:8080

> `nginx.conf` incluye el `location /ollama/` con `proxy_pass` a `127.0.0.1:11434`
> (con `proxy_buffering off` para el streaming). Sin ese bloque el chat IA no
> funcionaría en producción, solo en desarrollo.

## Estructura

- `src/composables/useProducts.js` — CRUD de productos, estado compartido (singleton), persistencia en localStorage, validación e **IA local** (`getPurchaseSuggestions`, `STOCK_BAJO`).
- `src/composables/productImages.js` — Resolución de imágenes: ilustraciones propias (`img:<clave>`), URL externa o categoría.
- `src/components/ProductForm.vue` — Formulario de alta/edición (modal) con categorías de ferretería y campo opcional de imagen.
- `src/components/ProductList.vue` — Cuadrícula de tarjetas con imagen, badge de stock y acciones.
- `src/components/PurchaseSuggestions.vue` — Muestra las sugerencias de la IA local.
- `src/components/OllamaChat.vue` — Chat con Ollama local (streaming, con contexto del inventario).
- `src/assets/products/*.svg` — Ilustraciones de productos (~1,5 KB cada una).
- `src/assets/hero.png` — Ilustración de la cabecera.
- `src/App.vue` — Layout, barra superior, KPIs, búsqueda, filtros, tema claro/oscuro y modal.
- `src/style.css` — Tokens de color (claro/oscuro), tipografías y todos los estilos.
- `Modelfile` — Definición del modelo `qwen-coder-fabio`.
- `vite.config.js` — Puerto 5173, `host: '0.0.0.0'` y proxy `/ollama` a `127.0.0.1:11434`.
- `nginx.conf` — Configuración de NGINX (puerto 8080 + proxy `/ollama`).
