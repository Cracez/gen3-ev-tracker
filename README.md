# Gen3 EV Tracker · Rojo Fuego / Verde Hoja (Switch)

Calculadora y rastreador competitivo de **Effort Values (EVs)** diseñado específicamente para jugadores de **Pokémon Rojo Fuego y Verde Hoja (Nintendo Switch)**, con arquitectura **offline-first (PWA)** y modelo de datos escalable a **Rubí / Zafiro / Esmeralda (`RSE`)** y sincronización en la nube con **Supabase**.

---

## Características principales

- **Reglas exactas de 3ª Generación:**
  - Límite global de **510 EVs** por Pokémon y tope configurable por estadística (**252 óptimo competitivo** con bloqueo suave, desbloqueable a **255 técnico**).
  - Multiplicadores de combate acumulables: **Pokérus (`×2`)**, **Vestidura / Macho Brace (`×2`)** y ambos combinados (**`×4`**).
  - **Vitaminas (`+10`):** sin multiplicadores, bloqueadas estrictamente en **100 EVs** por estadística (clamp exacto, ej. `94 → 100`) y respetando el tope global de `510`.
  - **Bayas reductoras (`-10`):** lógica lista para **Esmeralda** (resta `-10` incluso por encima de `100 EVs`, clamped a `0`).
  - Alerta visual de **EV extra** cuando se suman EVs en una estadística con meta `0`.
- **Arquitectura híbrida con PokéAPI v2 + Offline-First:**
  - **Build-time (`npm run sync:pokeapi`):** valida y sincroniza los 151 Pokémon de Kanto + Dunsparce (`#206`, Isla Tera) desde PokéAPI v2 hacia `src/data/species.json`, incluyendo `evYield` y `baseStats`.
  - **Runtime (`pokeApiService.ts`):** consulta en vivo `/pokemon/{id}` y `/pokemon/{id}/encounters` con caché de doble capa (memoria + `localStorage`, TTL 7 días), caché Workbox `StaleWhileRevalidate` y *fallback* automático al catálogo local si no hay internet.
  - **Proyección exacta de stats Gen 3:** calcula estadísticas proyectadas a **Nv. 50 / Nv. 100** según IVs (`31 / 15 / 0`), Naturaleza (`+10% / -10%`) y EVs actuales vs. objetivo.
- **Reemplazo de Wiki — Tabla de Yields + Buscador de Rutas FRLG:**
  - Filtrado por estadística objetivo (`PS`, `Ataque`, `Defensa`, `Atq esp.`, `Def esp.`, `Vel.`) y edición (`Rojo Fuego` / `Verde Hoja`).
  - Rutas curadas con indicador **100% Puro** (Cueva Diglett, Mt. Moon B1F, Ruta 21 Tangela, Ruta 6 Surf, Isla Tera Dunsparce) y botón **Registrar KO** en un toque.
- **PWA Mobile-First + Caja de Entrenamiento:**
  - Operación con una sola mano en móvil junto a la consola, historial **Deshacer** por Pokémon y respaldo/restauración en JSON.

---

## Stack Tecnológico

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Zustand, Lucide Icons
- **PWA:** `vite-plugin-pwa` (Workbox offline shell + caché de sprites y PokéAPI)
- **Testing:** Vitest + JSDOM
- **Backend / Sync Ready:** Esquema PostgreSQL + RLS en `supabase/migrations/0001_initial_schema.sql` con campo `game_version` (`'FRLG' | 'RSE'`) e interfaz `TrainingRepository` en `src/services/storage/repository.ts`.

---

## Estructura del Proyecto

```text
├── public/icons/                 # Iconos SVG para PWA
├── scripts/
│   └── sync-pokeapi.mjs          # Sincronización y auditoría de especies desde PokéAPI v2
├── src/
│   ├── app/App.tsx               # Shell responsive (Desktop Figma + Mobile 1-hand tabs)
│   ├── components/               # Sprite con fallback offline y Toast con Deshacer
│   ├── data/                     # Catálogos estáticos (25 naturalezas, 152 especies, spots FRLG)
│   ├── domain/gen3/              # Motor puro de reglas Gen 3 y proyección de stats + tests
│   ├── features/
│   │   ├── box/                  # Caja de Entrenamiento + Exportar/Importar JSON
│   │   ├── ev-counter/           # Perfil lateral + Grid 2x3 de contadores y vitaminas
│   │   ├── pokeapi/              # Modal inspector en vivo (Stats Nv.50/100 y Zonas FRLG)
│   │   ├── pokemon-form/         # Alta/edición de Pokémon con presets competitivos
│   │   └── route-finder/         # Tabla de EV yields + Mejores Rutas FRLG
│   ├── services/
│   │   ├── api/                  # Cliente PokéAPI v2 con caché híbrida y fallback offline
│   │   └── storage/              # Interfaz TrainingRepository + LocalStorageRepository
│   └── store/                    # Estado global Zustand + pila Undo
├── supabase/migrations/          # Esquema SQL listo para Supabase Auth + Cloud Sync
└── vercel.json                   # Configuración de despliegue SPA + headers PWA
```

---

## Scripts disponibles

```bash
# Instalar dependencias
npm install

# Desarrollo local
npm run dev

# Ejecutar suite de tests unitarios (motor Gen 3, catálogos, servicio PokéAPI)
npm test

# Verificación de tipos + build de producción + generación de Service Worker
npm run build

# Re-sincronizar especies y EV yields desde PokéAPI v2
npm run sync:pokeapi
```

---

## Despliegue en Vercel

1. Sube este repositorio a **GitHub**.
2. Importa el proyecto en [vercel.com/new](https://vercel.com/new).
3. Vercel detectará automáticamente `Vite`, `npm run build` y `dist/` gracias a `vercel.json`.
4. No requiere variables de entorno para la versión offline-first (consulta `.env.example` cuando conectes Supabase).
