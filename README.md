# Desubase

Catálogo personal de lecturas de manga, con tres estanterías: **Leídas**, **Leyendo** y **Pendientes**.

Se abre en <https://raafgl.github.io/desubase/> y se puede instalar en el móvil o en el ordenador. Funciona sin conexión.

## Dónde están los datos

La colección vive en el navegador (IndexedDB). Si se conecta un repositorio privado de GitHub desde **Menú → Sincronización**, todos los dispositivos con la clave ven lo mismo. Este repositorio solo tiene la aplicación: aquí no hay datos de nadie.

El repositorio de datos guarda la colección, las portadas y las listas de Leyendo y Pendientes. Sus tareas buscan los capítulos nuevos y leen los enlaces que se pegan en **Añadir** (X, MANGA Plus, MangaDex, Weeb Central, AniList y MangaUpdates).

## Trabajar en local

Hace falta Node 22.

```bash
npm install
npm run dev      # http://localhost:3000
```

| Orden                             | Qué hace                                      |
| --------------------------------- | --------------------------------------------- |
| `npm run build`                   | Compila la app en `dist/`                     |
| `npm test`                        | Recorre la app compilada con datos inventados |
| `npm run lint` y `npm run format` | Comprueban los tipos y dan formato al código  |

La primera vez, las pruebas necesitan un navegador: `npx playwright install chromium`.

## Publicar

Cada cambio llega en una propuesta (_pull request_), que pasa los tipos, el formato y las pruebas. Al fusionarla en `main` se repiten y, si pasan, la web se publica sola.

## Cómo está organizado

| Carpeta           | Contenido                                                                     |
| ----------------- | ----------------------------------------------------------------------------- |
| `src/components/` | Pantallas, fichas, paneles y ventanas                                         |
| `src/data/`       | Colección, estanterías, portadas, copias, importar y exportar, sincronización |
| `src/lib/`        | Filtros, textos, autores y formularios, sin interfaz                          |
| `src/i18n/`       | Textos en español e inglés                                                    |
| `src/scene/`      | Fondo animado                                                                 |
| `src/styles/`     | Estilos y tipografías                                                         |
| `tests/`          | Pruebas de extremo a extremo                                                  |

Las tipografías son Space Grotesk y Space Mono, con licencia SIL Open Font License (incluida en `src/assets/fonts/`).
