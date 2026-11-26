# Portfolio de Bryan Castaño

Portfolio de una sola página creado con React, Vite, Tailwind CSS 4 y GSAP. Reúne proyectos, experiencia, formación, perfil técnico y contacto en una secuencia pensada para reclutadores.

## Desarrollo

```bash
npm install
npm run dev
```

## Comprobaciones

```bash
npm run build
npm run lint
npm run test:e2e
```

Las pruebas de navegador comprueban la página a 3840, 1440, 768, 430, 390 y 320 píxeles, la ausencia de desbordamiento horizontal, el enlace al CV, el menú móvil y la respuesta visual de los proyectos al pasar el ratón. Playwright necesita Chromium instalado con `npx playwright install chromium`.

## Registro de visitas

El panel está en `/admin` de la web de Cloudflare Pages. Las visitas se guardan en D1 mediante las funciones de `functions/`; la lógica compartida está en `server/`.

Una visita se cuenta una vez por sesión de pestaña, tras 5 segundos con la página visible, alguna interacción y Cloudflare Turnstile. El servidor descarta además robots declarados y redes de centros de datos. Ningún filtro detecta todos los bots. Para excluir un navegador propio, abre la web con `?no-contar` (o `?contar` para volver a contarlo) en cada dominio.

### Probarlo en local

1. Crea `.env.local` con la clave de sitio de prueba de Turnstile, `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000BB`.
2. Crea `.dev.vars` con `ADMIN_PASSWORD` (aleatoria, mínimo 16 caracteres) y la clave secreta de prueba, `TURNSTILE_SECRET=1x0000000000000000000000000000000AA`.
3. Ejecuta `npm run db:local` y `npm run dev:full`, y abre `http://127.0.0.1:8788/admin`.

Con `npm run dev` la web funciona, pero no hay API ni panel con datos.

### Configuración en producción

| Dónde | Nombre | Valor |
|---|---|---|
| Turnstile | widget | Modo invisible, con los dos dominios del portfolio |
| D1 | base de datos | Crearla y ejecutar en ella `db/schema.sql` |
| Pages, enlace D1 | `DB` | La base anterior |
| Pages, secretos | `ADMIN_PASSWORD`, `TURNSTILE_SECRET` | Contraseña aleatoria y clave secreta del widget |
| Pages, variable | `ALLOWED_ORIGINS` | `https://bryan-portfolio-pi.vercel.app,https://bryancas.qzz.io` (dominios servidos por Vercel) |
| Pages, compilación | `VITE_TURNSTILE_SITE_KEY` | Clave de sitio del widget |
| Vercel, compilación | `VITE_TURNSTILE_SITE_KEY` | La misma clave de sitio |
| Vercel, compilación | `VITE_VISIT_ENDPOINT` | `https://bryanportfolio.pages.dev/api/visit` |

Sin `VITE_TURNSTILE_SITE_KEY` la web no registra nada. No subas `.env.local` ni `.dev.vars`.

## Contenido

- Los proyectos, puestos, estudios y tecnologías se mantienen en `src/portfolioData.js`.
- El CV que descarga la web se genera con `scripts/build_cv.py`, usando el Python del entorno con ReportLab.
- La versión anterior del portfolio se conserva en la rama `main-old`.

## Dirección visual

La paleta combina un fondo granate casi negro (`#171313`), texto marfil (`#f0e9de`) y acentos cobre (`#d99578`). El fondo oscuro da presencia a las capturas y al retrato, mientras que la tipografía de gran tamaño concentra la atención en el nombre y los proyectos. La fotografía se adaptó cromáticamente sin cambiar la identidad del retratado.

Se estudiaron portfolios profesionales actuales como [Pablo Míguez](https://www.pablomiguez.dev/projects/portfolio), [Antoine Sillard](https://www.a-nerow.fr/en/projects/portfolio-personnel) y [Jeremy Antoni](https://www.jeremyantoni.com/projects/portfolio). Para los estados hover se revisó [InfoLaVelada](https://www.infolavelada.com/) y se adaptó su combinación de movimiento, borde iluminado y respuesta de imagen y flecha a la paleta de esta web. La composición y paleta son propias.

Para el proceso se instalaron y usaron las skills `find-skills`, `frontend-design`, `gsap-react`, `gsap-scrolltrigger`, `react-best-practices` y `redesign-skill`.
