# FundTracer

Aplicación de escritorio **standalone** construida con **Tauri v2**, **Rust**, **SQLite (`rusqlite`)** y **React + Vite** para la gestión privada de cuentas de fondeo, P&L y fiscalidad.

## Requisitos de desarrollo

- [Node.js](https://nodejs.org/) (v20+)
- [Rust](https://www.rust-lang.org/) (toolchain estable)
- Dependencias nativas de Tauri v2 para tu sistema operativo (en Windows: WebView2 Runtime)

## Desarrollo y compilación

```bash
# Instalar dependencias frontend
npm install

# Ejecutar pruebas unitarias
npm test

# Ejecutar pruebas del backend Rust
cd src-tauri && cargo test --lib && cd ..

# Abrir en modo desarrollo (ventana nativa Tauri)
npm run tauri:dev

# Compilar binario e instalador standalone
npm run tauri:build
```

## Estructura principal

- `src/` — Interfaz de usuario React, pantalla de carga inicial y lógica financiera/fiscal.
- `src-tauri/` — Backend nativo en Rust (`rusqlite` embebido, diálogos nativos y comandos Tauri IPC).
- `tests/` — Pruebas unitarias de cálculos financieros, fiscales y formateo.
