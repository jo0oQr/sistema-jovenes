# Sistema Jóvenes – App de asistencia y gestión del grupo de jóvenes

App web instalable (PWA) para llevar la asistencia, las actividades, las ventas y la tesorería del grupo de jóvenes de la iglesia. Funciona como la app del coro, pero es una copia aparte, con sus propios datos y accesos.

---

## 1. Objetivo

- Registrar la asistencia de los jóvenes a discipulados, cultos y actividades.
- Llevar el control de ventas (rifas y platos únicos) y de la tesorería.
- Mostrar a todos los jóvenes las actividades programadas.
- Usarla cómodamente desde el teléfono.

## 2. Usuarios y accesos

| Rol | Cantidad | Permisos |
|---|---|---|
| Líder de jóvenes | 1 | Administrador |
| Tesorero | 1 | Administrador |
| Secretaria | 1 | Administrador |
| Jóvenes (visitantes) | Todos | Solo ver las actividades programadas |

- Ingreso de los 3 administradores con correo de Google.
- La gente del coro no debe poder entrar a esta app.
- Los jóvenes solo ven el calendario de actividades programadas, sin editar nada.

## 3. Tecnologías (simples)

- HTML, CSS y JavaScript (sin frameworks).
- PWA (instalable en el teléfono, con manifest y service worker).
- Base de datos y autenticación: Firebase (se conecta al final del desarrollo).
- Publicación: Netlify.
- Diseño previo: Google Stitch.
- Código con comentarios por sección (por ejemplo: "pantalla jóvenes", "calendario jóvenes").

## 4. Paleta de colores

| Color | Código |
|---|---|
| Café muy oscuro | `#1A120E` |
| Café oscuro | `#3A2418` |
| Café medio | `#6B4A2E` |
| Café claro / arena | `#A88462` |
| Beige | `#D5C4AE` |
| Gris oscuro | `#4A4A46` |

Uso sugerido (ajustable): fondo `#1A120E`, tarjetas `#3A2418`, botones y acentos `#6B4A2E` / `#A88462`, textos claros `#D5C4AE`, textos secundarios `#4A4A46`.

Reglas de diseño: sin emojis, sin cambios de apariencia que no se hayan pedido, estilo sobrio.

## Tipografía

- Fuente única en toda la app: la del sistema de Apple (San Francisco).
- Se define una sola vez en `estilos.css`, en la variable `--fuente`.
- Regla: no escribir `font-family` en otros archivos CSS; usar `var(--fuente)`.
- Las fuentes de respaldo son Segoe UI y Roboto, para Windows y Android.

## 5. Módulos

### 5.1 Jóvenes
- Crear, modificar y eliminar jóvenes.
- Datos: nombre y fecha de nacimiento.
- Los cumpleaños se ven en el calendario con un punto y el texto "Cumpleaños" con el nombre.

### 5.2 Calendario de actividades
- Viernes por defecto; se pueden registrar otros días de la semana (actividades externas).
- Cada día permite registrar asistencia.
- Visible para todos los jóvenes (solo lectura).

### 5.3 Tipos de actividad

| Tipo | Qué se registra |
|---|---|
| Culto de jóvenes (fin de mes) | Encargados (elegidos entre los jóvenes inscritos), asistencia y tema |
| Discipulado | Solo asistencia: fue, no fue o permiso |
| Actividad programada | Qué se hizo y asistencia |
| Retiro de jóvenes | Asistencia |
| Cultos generales (lunes, jueves y viernes) | Quién coordina y quién predica |
| Vigilia | Organizadores, tema y asistencia |
| Actividades extraordinarias (cicletadas, salidas solidarias, pijamadas, retiros) | Asistencia |

### 5.4 Jóvenes no inscritos
- En cada actividad aparece la pregunta: "¿Algún otro joven no inscrito asistió?".
- Se agregan solo para ese día y no quedan en la lista del grupo.

### 5.5 Ventas
La sección se llama "Ventas" y se elige entre rifa y plato único.

**Rifa**
- Día del sorteo, inicio y fin de venta de números.
- Jóvenes designados para vender (de la lista del grupo).
- Por cada número: número, nombre y apellido, pago (efectivo, transferencia o pendiente).

**Plato único**
- Valor del plato, cupo total (definido en el momento), inicio y fin de venta.
- Cada comprador: cantidad de platos y método de pago (efectivo, transferencia o pendiente).
- Entrega parcial: si alguien compró 5 y retira 3, quedan 2 pendientes. Sale de "por entregar" solo cuando retira todos; nunca se borra.
- Registro del dinero en efectivo y en transferencia.

### 5.6 Tesorería
- Ingresos de rifas, platos únicos y otros eventos.
- Separación entre efectivo y transferencia.

## 6. Pantallas principales

1. Ingreso con Google.
2. Inicio / calendario.
3. Detalle de actividad y asistencia.
4. Lista de jóvenes.
5. Ventas (rifas y platos únicos).
6. Tesorería.
7. Vista pública de actividades programadas.

## 7. Requisitos no funcionales

- Pensada para teléfono (diseño responsive, primero móvil).
- Instalable en la pantalla de inicio.
- Datos separados de la app del coro.
- Código simple y comentado.

## 8. Plan de desarrollo

1. Diseño en Google Stitch con la paleta definida.
2. Armar la app paso a paso, sección por sección.
3. Probar con datos locales.
4. Conectar Firebase (base de datos y acceso).
5. Publicar en Netlify e instalar en los teléfonos.

## 9. Pendientes por definir

- Nombre final de la app y del sitio en Netlify.
- Logo e ícono de la app.
- Si habrá notificaciones (requieren plan de pago en Firebase).