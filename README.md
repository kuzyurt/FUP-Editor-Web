# FUP Editor Web

Web-based IEC 61131-3 Function Block Diagram (FBD / FUP) editor and PLC logic simulator built with React, TypeScript, and Vite.

Live demo: [fup-editor-web.vercel.app](https://fup-editor-web.vercel.app)

## Features

- Visual Function Block Diagram editor with smart wiring and variable mapping (%I, %Q, %M)
- Interactive PLC logic simulation mode
- IEC 61131-3 Structured Control Language (SCL) code generation
- Truth table generator
- JSON project import/export, built-in example circuits, and PDF export

## Development

```bash
git clone https://github.com/kuzyurt/FUP-Editor-Web.git
cd FUP-Editor-Web
npm install
npm run dev
```

Then open http://localhost:3000.

## Scripts

- 
pm run dev — start local Vite dev server on port 3000
- 
pm run build — production build to dist/
- 
pm run preview — preview production build locally