# Technology Stack

**Analysis Date:** 2026-02-09

## Languages

**Primary:**
- JavaScript (ES2020+) - All application code

**Secondary:**
- HTML5 - Entry point (`index.html`)
- CSS3 - Styling (`src/App.css`, `src/index.css`)

## Runtime

**Environment:**
- Node.js (system version v23.10.0, no version constraints in project)
- Browser environment (ECMAScript modules)

**Package Manager:**
- npm (lockfile version 3)
- Lockfile: `package-lock.json` present and committed

## Frameworks

**Core:**
- React 19.2.4 - UI library
- React DOM 19.2.0 - DOM rendering

**Testing:**
- Not detected

**Build/Dev:**
- Vite 7.2.4 - Build tool and dev server
- @vitejs/plugin-react 5.1.1 - React Fast Refresh support (uses Babel)
- ESLint 9.39.1 - Linting

## Key Dependencies

**Critical:**
- react ^19.2.0 - Latest major version with new rendering APIs (createRoot)
- react-dom ^19.2.0 - Browser DOM integration

**Infrastructure:**
- vite ^7.2.4 - Modern build tool with HMR, handles module bundling and dev server

**Development Quality:**
- eslint-plugin-react-hooks 7.0.1 - Enforces React Hooks rules
- eslint-plugin-react-refresh 0.4.24 - Validates Fast Refresh compatibility
- @eslint/js 9.39.1 - ESLint base configuration
- globals 16.5.0 - Global variable definitions for linting

**Type Support:**
- @types/react 19.2.5 - TypeScript definitions (not actively using TypeScript)
- @types/react-dom 19.2.3 - TypeScript definitions

## Configuration

**Environment:**
- No environment variables detected
- No `.env` files present
- Configuration is static through config files

**Build:**
- `vite.config.js` - Vite configuration with React plugin
- `eslint.config.js` - ESLint flat config format
- `package.json` - Project metadata and scripts

**Scripts:**
```bash
npm run dev      # Start Vite dev server with HMR
npm run build    # Production build
npm run lint     # Run ESLint
npm run preview  # Preview production build
```

**Linting:**
- ECMAScript 2020 syntax support
- Browser globals enabled
- React Hooks rules enforced
- React Refresh rules for HMR compatibility
- Custom rule: Allow unused vars matching `^[A-Z_]` pattern

## Platform Requirements

**Development:**
- Node.js (no specific version pinned, currently using v23.10.0)
- npm for dependency management
- Modern browser with ES2020 support

**Production:**
- Static hosting (Vite produces static assets)
- No server-side rendering detected
- No backend/API server in this repository

---

*Stack analysis: 2026-02-09*
