# React Router Persistent State

A `useState`-like hook that keeps state in the URL query string through **React Router**. It's the React Router flavour of `useSearchParamsState` from [`@sasha.p/use-persistent-state`](https://github.com/stushurik/use-persistent-state), and it works with the same schemas and data types.

- 🔒 **Type-safe**: the state type is inferred from the schema
- 🧭 **Goes through the router**: updates use React Router's navigation (`replace`, `state`, ...) instead of writing to `window.history`
- 🧩 **One query param per field**, with defaults and `null` for missing values
- 📦 Tiny: about 1 kB, no runtime dependencies

---

## Installation

```bash
npm i @sasha.p/react-router-persistent-state @sasha.p/use-persistent-state
```

Peer dependencies:

| Package                         | Version              |
| ------------------------------- | -------------------- |
| `@sasha.p/use-persistent-state` | `^1.1.0`             |
| `react-router-dom`              | `^6.0.0 \|\| ^7.0.0` |
| `react`, `react-dom`            | `>=18.2.0`           |

The hook must be rendered inside a React Router router (`<BrowserRouter>`, `createBrowserRouter`, ...).

---

## Quick start

```tsx
import { $Number, $String } from '@sasha.p/use-persistent-state';
import { useSearchParamsState } from '@sasha.p/react-router-persistent-state';

const schema = {
  page: $Number({ defaultValue: 1 }),
  query: $String(),
};

function ProductList() {
  // state: { page: number; query: string | null }
  const [state, setState] = useSearchParamsState(schema);

  return (
    <>
      <input
        value={state.query ?? ''}
        onChange={(e) =>
          setState((prev) => ({ ...prev, query: e.target.value, page: 1 }))
        }
      />
      <button
        onClick={() => setState((prev) => ({ ...prev, page: prev.page + 1 }))}
      >
        Next page
      </button>
    </>
  );
}
```

`/products?page=3&query=shoes` gives `{ page: 3, query: 'shoes' }`; `/products` gives `{ page: 1, query: null }`.

Data types (`$String`, `$Number`, `$Boolean`, `$StringArray`, `$NumberArray`, custom ones from `createDataTypeCtr`) come from `@sasha.p/use-persistent-state`. See [its README](https://github.com/stushurik/use-persistent-state#readme) for the full list and their options.

---

## `useSearchParamsState(schema, options?)`

Returns `[state, setState]`, like `useState`.

### Updating state

`setState` accepts an object or a function of the previous state. It **replaces** the state: fields left out of the update are reset to their defaults (or `null`).

```ts
// state: { page: 3, query: 'shoes' }
setState({ page: 4 });
// state: { page: 4, query: null }    ← query was reset

setState((prev) => ({ ...prev, page: 4 }));
// state: { page: 4, query: 'shoes' } ← query was kept
```

Each update navigates to the same path with new query params:

- Query params that aren't in the schema are kept.
- Fields that are `null` are removed from the URL.
- Empty values (`''`) are removed too, unless you use `emptyValues: 'preserve'`.

### Options

`options` are React Router's `NavigateOptions` (the options of `navigate()`) plus `emptyValues`:

```ts
const [state, setState] = useSearchParamsState(schema, {
  replace: true, // replace the history entry instead of pushing a new one
  state: { from: 'filters' }, // location.state for the navigation
  emptyValues: 'preserve',
});
```

`emptyValues: 'legacy' | 'preserve'` controls whether empty values are kept: with `'preserve'`, `?query=` reads as `''` and `''` is written to the URL, while a missing param gives the default (or `null`). The default, `'legacy'`, treats `''` as missing; it's deprecated and logs a one-time warning in development. See [Empty values](https://github.com/stushurik/use-persistent-state#empty-values) in the core README.

---

## `getPersistedValues(schema, options?)`

Reads the schema's values from the current URL outside React, e.g. in an event handler or a test. It reads `document.location`, so it sees the browser's URL, not the location of a `MemoryRouter`. On the server it returns the defaults.

```ts
import { getPersistedValues } from '@sasha.p/react-router-persistent-state';

const { page, query } = getPersistedValues(schema);
const values = getPersistedValues(schema, { emptyValues: 'preserve' });
```

---

## This package or the core's `useSearchParamsState`?

|                    | `@sasha.p/react-router-persistent-state` | `useSearchParamsState` from `@sasha.p/use-persistent-state` |
| ------------------ | ---------------------------------------- | ----------------------------------------------------------- |
| Router             | React Router 6 / 7                       | none, writes to `window.history`                            |
| Navigation options | React Router's `NavigateOptions`         | `{ replace }`                                               |
| Location source    | the router (works with `MemoryRouter`)   | `window.location`                                           |

Use this package in apps built on React Router, so URL changes go through the router and its loaders, blockers and `useLocation` stay in sync.

---

## Limitations

- **The state is read from the URL on mount only.** Navigating elsewhere (browser back/forward, `<Link>`, `navigate()`) changes the URL, but not the hook's state. This comes from the core and is planned to be fixed in its next major version ([use-persistent-state#6](https://github.com/stushurik/use-persistent-state/issues/6)).
