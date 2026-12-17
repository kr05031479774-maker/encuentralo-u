# Encuéntralo U

Aplicación web para que los estudiantes de una universidad registren, busquen y recuperen objetos perdidos (carnés, llaves, teléfonos, mochilas, libros, etc.).

> Proyecto universitario independiente.

> **Importante:** en esta versión los registros se guardan con `localStorage`, es decir, **solo en el navegador y dispositivo donde se crearon**. No se comparten entre estudiantes ni entre distintos dispositivos (ni siquiera entre dos navegadores de la misma persona).

## Funcionalidades

- Página de inicio con presentación y buscador.
- Registro de objetos **perdidos** y **encontrados** (nombre, categoría, descripción, lugar y fecha).
- Listado de todos los registros en tarjetas.
- Búsqueda por nombre, descripción, categoría y lugar (ignora mayúsculas y tildes).
- Filtros por estado (perdidos, encontrados, devueltos) y por categoría.
- Editar y eliminar registros (la eliminación pide confirmación).
- Marcar un objeto como **devuelto** y volver a abrirlo si fue un error.
- Mensajes de confirmación y de error cuando faltan datos.
- Diseño adaptable a computadora y teléfono.

## Tecnologías

- HTML, CSS y JavaScript puro (sin frameworks, sin instalación, sin compilar).
- [Font Awesome](https://fontawesome.com/) (iconos) y Google Fonts (tipografías), cargados por internet.
- `localStorage` del navegador para guardar los datos.

## Cómo ejecutarla

1. Descomprime el ZIP (o clona el repositorio) conservando las carpetas `css/` y `js/`.
2. Abre `index.html` en el navegador (doble clic).

Opcional, con un servidor local:

```bash
python3 -m http.server 8000
# luego abre http://localhost:8000
```

Se necesita conexión a internet solo para cargar iconos y tipografías.

## Estructura

```
encuentralo-u/
├── index.html        # Estructura de las tres vistas
├── css/styles.css    # Estilos y diseño adaptable
├── js/storage.js     # Lectura y escritura de datos (única parte que toca el almacenamiento)
├── js/app.js         # Lógica: formulario, filtros, búsqueda, acciones
├── README.md
└── .gitignore
```

## Almacenamiento y sus limitaciones

Los datos se guardan con `localStorage`, por lo que **sobreviven a recargar la página**, pero:

- **No se comparten entre estudiantes ni dispositivos.** Cada navegador tiene sus propios registros; lo que publica una persona no lo ve otra.
- Se pierden si se borran los datos del navegador o se usa el modo incógnito.
- Tienen un límite de unos 5 MB y no hay control de usuarios ni de permisos (cualquiera con acceso al navegador puede editar o borrar).

En esta versión **no existe base de datos compartida**. Para que la universidad la use de verdad, hace falta una.

## Cómo pasar a una base de datos compartida

Todo el acceso a datos está aislado en `js/storage.js`. Una opción sencilla y gratuita para empezar es [Supabase](https://supabase.com/) (PostgreSQL):

1. Crear un proyecto en Supabase y una tabla `registros` con las columnas `id`, `nombre`, `categoria`, `descripcion`, `lugar`, `fecha`, `estado`, `origen`, `creado`.
2. Activar autenticación (idealmente restringida a correos institucionales) y reglas de seguridad (Row Level Security) para que cada estudiante solo edite o borre lo suyo.
3. Reemplazar `load()` y `save()` por llamadas a la API de Supabase. Estas llamadas son asíncronas, así que `app.js` deberá adaptarse a `async/await`.

Firebase (Firestore) es una alternativa equivalente. Esto **no está implementado** en este proyecto.

## Subir a GitHub

```bash
cd encuentralo-u
git init
git add .
git commit -m "Versión inicial de Encuéntralo U"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/encuentralo-u.git
git push -u origin main
```

Puedes publicarla gratis activando GitHub Pages (Settings → Pages → rama `main`).
