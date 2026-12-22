# Doménica Viandas

Plataforma de viandas para empresas de **Doménica · Casa de comidas** (Ing. Maschwitz).
Las empresas contratan un abono, dan de alta a sus empleados y cada empleado elige su vianda
del menú de la semana desde el celular. Doménica recibe los pedidos ya separados por empresa,
listos para cocinar, rotular y repartir. Nadie paga ni ve precios dentro de la app.

> **Estado actual: mockup funcional.** Toda la lógica corre en el navegador y los datos
> se guardan en `localStorage` del dispositivo. No hay base de datos ni login real todavía.
> Sirve para recorrer los tres paneles, probar los flujos y ajustar el diseño antes de
> conectar Supabase.

## Qué se puede probar

| Panel | Para quién | Qué hace |
| --- | --- | --- |
| `/app` | Empleado (celular) | Elegir día y plato, guarnición o salsa, aclaraciones, ver y cambiar pedidos |
| `/empresa` | RRHH o encargado de la empresa | Alta y baja de empleados, carga por lista, pedidos de la planta, resumen del mes |
| `/admin` | Doménica | Pedidos por día (producción y lista por empresa), hojas y etiquetas imprimibles, menú semanal automático, menús especiales, catálogo de platos, empresas, resumen mensual y configuración |

La pantalla de ingreso tiene **accesos de demo** para entrar con un clic como empleado,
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

Otros comandos: `npm run build` (compilación de producción), `npm run lint`.

## Publicación en GitHub Pages

El workflow `.github/workflows/pages.yml` compila y publica en cada push a `main`. Requiere activar
una sola vez **Settings → Pages → Source: GitHub Actions**.

La app queda en `https://fabrizioturdo-dev.github.io/domenica/`. El prefijo `/domenica` sale de la
variable `NEXT_PUBLIC_BASE_PATH`, que define el workflow; en local no hace falta.

Los paneles piden sesión: si se abre `/admin/` o `/empresa/` sin haber ingresado, vuelve al inicio.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Turbopack)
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
└─ admin/                   # Doménica: pedidos, imprimir, menu, menu/especiales,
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
└─ store.tsx                # estado en memoria + localStorage; acciones de cada panel
```

Las acciones de `lib/store.tsx` tienen la misma firma que tendrán las Server Actions cuando
se conecte Supabase: el reemplazo es directo, sin tocar las pantallas.

## Próximos pasos

1. Supabase: tablas, RLS, login real y fotos de platos (ver plan técnico).
2. Carga masiva de empleados desde archivo `.xlsx` / `.csv`.
3. Logo definitivo de Doménica y fotos reales de los platos.
4. Notificaciones (WhatsApp o push) y PWA completa con service worker.
