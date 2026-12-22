# Doménica Viandas

Plataforma de viandas para empresas de **Doménica · Casa de comidas** (Ing. Maschwitz).
Las empresas contratan un abono, dan de alta a sus empleados y cada empleado elige su vianda
del menú de la semana desde el celular. Doménica recibe los pedidos ya separados por empresa,
listos para cocinar, rotular y repartir. Nadie paga ni ve precios dentro de la app.

La misma app tiene dos versiones:

- **Real** (por defecto): usuarios, permisos y datos en Supabase. Se publica en
  `https://fabrizioturdo-dev.github.io/domenica/plataforma/`.
- **Demo** (`NEXT_PUBLIC_DEMO=1`): datos de ejemplo guardados en el navegador, con accesos de un clic.
  Se publica en `https://fabrizioturdo-dev.github.io/domenica/`.

## Paneles

| Panel | Para quién | Qué hace |
| --- | --- | --- |
| `/app` | Empleado (celular) | Elegir día y plato, guarnición o salsa, aclaraciones, ver y cambiar pedidos |
| `/empresa` | RRHH o encargado de la empresa | Alta y baja de empleados, carga por lista, pedidos de la planta, resumen del mes |
| `/admin` | Doménica | Pedidos por día (producción y lista por empresa), detalle diario para la cocina, hojas y etiquetas imprimibles, menú semanal automático, menús especiales, catálogo de platos, empresas, resumen mensual y configuración |

En la demo, la pantalla de ingreso tiene **accesos de demo** para entrar con un clic como empleado,
empresa o casa de comidas, y un **reloj de demo** para mover la fecha y la hora y ver
cómo se abren y cierran los días de pedido.

### Reglas de negocio implementadas

- **Horario de corte:** se pide hasta las 11:00 del día de servicio anterior (para un lunes,
  el viernes). Cambios y cancelaciones hasta las 10:00 de ese mismo día. Ambos horarios se
  cambian desde Configuración.
- **Menú semanal automático:** cada semana se arma con `platosPorDia` platos por día, sin
  repetir dentro de la semana, evitando los de las dos semanas anteriores, variando el grupo
  (proteína, pasta o masa, liviano o vegetariano) y priorizando los que hace más tiempo no salen.
  Doménica lo revisa, cambia platos y lo publica. Solo los menús publicados son visibles.
- **Menús especiales:** reemplazan al automático en una fecha puntual y avisan si ya hay pedidos
  con platos que no están en el nuevo menú.
- **Feriados y días de servicio:** el menú los saltea y el corte se corre al día anterior hábil.
- **Baja de empleado:** cancela sus pedidos futuros.
- **Platos con restricción de día** (ej. filet de merluza solo martes y jueves).

## Correr en local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`. Para verlo en el celular, usá la IP de red que muestra la consola.

Para correr la demo en lugar de la versión real, definí `NEXT_PUBLIC_DEMO=1` antes de `npm run dev`.

Otros comandos: `npm run build` (compilación de producción), `npm run lint`.

## Publicación en GitHub Pages

El workflow `.github/workflows/pages.yml` compila y publica en cada push a `main`. Requiere activar
una sola vez **Settings → Pages → Source: GitHub Actions**.

El prefijo de cada versión sale de la variable `NEXT_PUBLIC_BASE_PATH`, que define el workflow; en local
no hace falta.

Los paneles piden sesión: si se abre `/admin/` o `/empresa/` sin haber ingresado, vuelve al inicio.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Turbopack)
- [Supabase](https://supabase.com): base de datos con permisos por fila, usuarios, fotos y una función para dar de alta usuarios
- [Tailwind CSS 4](https://tailwindcss.com) con los tokens de la identidad visual de Doménica
- [Lucide](https://lucide.dev) para íconos · tipografías **Bitter** y **DM Sans** (Google Fonts)
- PWA básica (`app/manifest.ts` e íconos en `public/`) para instalar en el celular
- Export estático (`output: "export"`) publicado en GitHub Pages: cada push a `main` publica

## Estructura

```
app/
├─ page.tsx                 # ingreso + accesos de demo
├─ app/                     # empleado: menú, pedido, mis-pedidos, cuenta
├─ empresa/                 # empresa: resumen, empleados, pedidos, resumen del mes
└─ admin/                   # Doménica: pedidos, cocina, imprimir, menu, menu/especiales,
                            #   platos, empresas, resumen, configuracion
components/
├─ ui/                      # botón, tarjeta, chip, campos, diálogo, avisos, foto de plato
├─ shell/                   # guardia por rol, panel lateral (escritorio) y app móvil
├─ admin/                   # selector de día, selector de plato, cabecera de menú
└─ demo/                    # reloj de la demo
lib/
├─ tipos.ts                 # modelo de datos (refleja las tablas del plan técnico)
├─ datos/platos.ts          # catálogo de ~55 platos de la carta de Doménica
├─ datos/semilla.ts         # empresas, usuarios, menús y pedidos de ejemplo
├─ horarios.ts              # cortes y días de servicio
├─ armar-menu.ts            # algoritmo del menú semanal
├─ consultas.ts             # lecturas sobre el estado (producción, por empresa, resúmenes)
├─ store-contexto.ts        # contrato común: datos y acciones de cada panel
├─ store-supabase.tsx       # versión real
├─ store-demo.tsx           # versión demo (localStorage)
└─ store.tsx                # elige una u otra
```

## Próximos pasos

1. Logo definitivo de Doménica y fotos reales de los platos.
2. Carga masiva de empleados desde archivo `.xlsx` / `.csv` (hoy se pegan las celdas).
3. Notificaciones (WhatsApp o push) y PWA completa con service worker.
