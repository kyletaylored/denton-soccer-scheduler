# Codebase Structure

**Analysis Date:** 2026-02-09

## Directory Layout

```
denton-soccer-scheduler/
├── .claude/              # Claude agent configuration
├── .git/                 # Git repository metadata
├── .planning/            # Planning and documentation
│   └── codebase/         # Codebase analysis documents
├── node_modules/         # NPM dependencies
├── public/               # Static assets served as-is
├── src/                  # Application source code
│   └── assets/           # Bundled static resources
├── .gitignore            # Git ignore patterns
├── eslint.config.js      # ESLint configuration
├── index.html            # HTML entry point
├── package.json          # NPM package manifest
├── package-lock.json     # Dependency lock file
├── README.md             # Project documentation
└── vite.config.js        # Vite build configuration
```

## Directory Purposes

**src/**
- Purpose: All application source code
- Contains: React components (.jsx), styles (.css), assets
- Key files: `main.jsx` (entry point), `App.jsx` (root component)

**src/assets/**
- Purpose: Bundled static resources
- Contains: SVG images, logos imported in components
- Key files: `react.svg`

**public/**
- Purpose: Static files served directly without bundling
- Contains: Favicon, images served at root URL
- Key files: `vite.svg`

**.planning/codebase/**
- Purpose: Codebase analysis and documentation
- Contains: Architecture, structure, conventions documentation
- Generated: Yes (by GSD agents)
- Committed: Yes

**node_modules/**
- Purpose: Installed NPM dependencies
- Generated: Yes (by npm install)
- Committed: No

## Key File Locations

**Entry Points:**
- `index.html`: Browser entry point, references main.jsx
- `src/main.jsx`: JavaScript entry point, initializes React app

**Configuration:**
- `vite.config.js`: Vite bundler configuration
- `eslint.config.js`: Linting rules and plugins
- `package.json`: Dependencies and scripts

**Core Logic:**
- `src/App.jsx`: Root React component
- `src/App.css`: Root component styles
- `src/index.css`: Global styles

**Testing:**
- Not present (no test files or configuration detected)

## Naming Conventions

**Files:**
- React components: PascalCase (e.g., `App.jsx`)
- Entry points: lowercase (e.g., `main.jsx`)
- Styles: Match component name (e.g., `App.css` for `App.jsx`)
- Global styles: Descriptive lowercase (e.g., `index.css`)

**Directories:**
- Lowercase, descriptive (e.g., `src`, `public`, `assets`)

**Extensions:**
- JavaScript with JSX: `.jsx`
- Plain JavaScript: `.js`
- Styles: `.css`

## Where to Add New Code

**New Component:**
- Primary code: `src/ComponentName.jsx`
- Styles: `src/ComponentName.css` (if needed)
- Tests: Not applicable (testing not set up)

**New Feature:**
- Primary code: `src/` (add component files at root level)
- For complex features: Consider creating `src/components/` or `src/features/` subdirectories

**Utilities:**
- Shared helpers: `src/utils/` (directory does not exist yet, create as needed)
- Shared hooks: `src/hooks/` (directory does not exist yet, create as needed)

**New Pages/Routes:**
- Implementation: `src/pages/` (directory does not exist yet, create as needed)
- Note: No routing library detected, add react-router-dom if multi-page navigation needed

**Static Assets:**
- Bundled assets (imported in code): `src/assets/`
- Public assets (referenced by URL): `public/`

## Special Directories

**.planning/**
- Purpose: GSD planning and codebase documentation
- Generated: Yes (by GSD agents)
- Committed: Yes (source of truth for codebase knowledge)

**dist/**
- Purpose: Production build output
- Generated: Yes (by `npm run build`)
- Committed: No (in .gitignore)

**node_modules/**
- Purpose: Installed dependencies
- Generated: Yes (by `npm install`)
- Committed: No (in .gitignore)

---

*Structure analysis: 2026-02-09*
