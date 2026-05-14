# Client App

The frontend is organized as a small production React app with a feature-based structure.

## Structure

- `src/app` for app-level providers and bootstrap logic
- `src/pages` for page composition
- `src/features/discover` for the story feed feature, hooks, and UI pieces
- `src/shared` for reusable API, hooks, constants, and utilities
- `src/styles` for global CSS

## Runtime

- The client reads the API base URL from `VITE_API_BASE_URL`
- If unset, it defaults to `http://127.0.0.1:3000`

## Build

```bash
bun run build
```
