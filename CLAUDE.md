# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server with HMR
npm run build     # Production build to dist/
npm run preview   # Preview production build locally
npm run lint      # Run ESLint
```

No test suite is configured.

## Architecture

This is a React 19 + Vite app for parsing Purchase Order files. Entry point: `src/main.jsx` → `src/App.jsx`.

**Key dependencies:**
- `papaparse` — CSV parsing
- `pdfjs-dist` — PDF parsing
- `react-dropzone` — drag-and-drop file upload

The app is a single-page tool: users drop/select PO files (PDF or CSV), the app parses them and displays structured data. All parsing happens client-side.

## ESLint

Uses flat config (`eslint.config.js`). `no-unused-vars` ignores names matching `/^[A-Z_]/` (constants/components). Covers `.js` and `.jsx` files only.
