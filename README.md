# TrackOre

MVP de DNI Digital para activos operativos mediante etiquetas QR, trazabilidad por operador, centro logistico y ubicacion, con alertas inteligentes de inventario.

## Funcionalidades

- Login demo por rol: administrador, supervisor y operador.
- Administracion de usuarios, roles, centros logisticos, areas y supervisores.
- Escaneo QR con registro de operador, hora, GPS, ubicacion y condicion.
- Vista "Mis Escaneos" para operadores.
- Dashboard operativo para administradores y supervisores.
- Inventario de activos con campos SAP.
- Carga masiva CSV para activos y generacion de QRs.
- Centro de alertas accionables: stock critico, sin movimiento y sin ubicacion.
- Etiquetas QR industriales imprimibles.

## Stack

- React + TypeScript + Vite
- Cloudflare Pages Functions
- Cloudflare D1
- Wrangler
- Lucide React

## Desarrollo

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Cloudflare Pages Dev

```bash
npm run build
npx wrangler pages dev dist --port 8790 --persist-to .wrangler/state/v3
```
