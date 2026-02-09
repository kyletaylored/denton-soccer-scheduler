# Coding Conventions

**Analysis Date:** 2026-02-09

## Naming Patterns

**Files:**
- Components: PascalCase with `.jsx` extension (e.g., `App.jsx`)
- Entry points: lowercase with `.jsx` extension (e.g., `main.jsx`)
- Styles: Component-specific styles match component name (e.g., `App.css`, `index.css`)

**Functions:**
- React components: PascalCase (e.g., `App`, `StrictMode`)
- State setters: camelCase with `set` prefix (e.g., `setCount`)
- Arrow functions preferred for inline callbacks

**Variables:**
- camelCase for all variables (e.g., `count`, `reactLogo`, `viteLogo`)
- State variables: descriptive nouns (e.g., `count`)

**Types:**
- Not applicable (JavaScript codebase, TypeScript types available but not used in source)

## Code Style

**Formatting:**
- No formatter config detected (no .prettierrc or similar)
- 2-space indentation observed in source files
- Single quotes for imports
- JSX attributes use double quotes

**Linting:**
- ESLint 9.39.1 with flat config format
- Config file: `eslint.config.js`
- Key rules enabled:
  - `@eslint/js` recommended rules
  - React Hooks rules (enforced)
  - React Refresh rules for Vite HMR
  - Custom rule: `no-unused-vars` with exception for uppercase constants (`varsIgnorePattern: '^[A-Z_]'`)
- ECMAScript 2020 features enabled
- Browser globals available

## Import Organization

**Order:**
1. React core imports (e.g., `import { useState } from 'react'`)
2. External libraries (e.g., `import { createRoot } from 'react-dom/client'`)
3. Local assets (e.g., `import reactLogo from './assets/react.svg'`)
4. Styles (e.g., `import './App.css'`)
5. Local components (e.g., `import App from './App.jsx'`)

**Path Aliases:**
- No path aliases configured
- Relative imports used throughout (`./App.jsx`, `./index.css`)
- Root-relative imports for public assets (`/vite.svg`)

## Error Handling

**Patterns:**
- No explicit error handling detected in current source files
- React StrictMode enabled in `src/main.jsx` for development warnings

## Logging

**Framework:** console (native browser console)

**Patterns:**
- No logging statements detected in source files
- Development mode uses Vite's built-in logging
- React StrictMode provides development warnings

## Comments

**When to Comment:**
- Reference URLs for external resources (e.g., `// https://vite.dev/config/` in `vite.config.js`)
- Minimal commenting observed in source code

**JSDoc/TSDoc:**
- Not used in current codebase

## Function Design

**Size:** Small, focused functions (example: `App` component is 33 lines)

**Parameters:**
- React hooks use destructured state (e.g., `const [count, setCount] = useState(0)`)
- Event handlers use inline arrow functions (e.g., `onClick={() => setCount((count) => count + 1)}`)

**Return Values:**
- React components return JSX
- Default exports used for components

## Module Design

**Exports:**
- Default exports for components (e.g., `export default App`)
- Named exports from React (`import { useState } from 'react'`)

**Barrel Files:**
- Not used (codebase too small, only 2 source files)

---

*Convention analysis: 2026-02-09*
