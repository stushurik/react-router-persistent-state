# React Router Persistent State

A `useState`-like hook that keeps state in the URL query string through **React Router**. It's the React Router flavour of `useSearchParamsState` from [`@sasha.p/use-persistent-state`](https://github.com/stushurik/use-persistent-state), and it works with the same schemas and data types.

- 🔒 **Type-safe**: the state type is inferred from the schema
- 🧭 **Goes through the router**: updates use React Router's navigation (`replace`, `state`, ...) instead of writing to `window.history`
- 🧩 **One query param per field**, with defaults and `null` for missing values
- 🔁 **Follows the URL**: back/forward, `<Link>` and `navigate()` update the state
- 📦 Tiny: under 1 kB, no runtime dependencies

---

## Installation

```bash
npm i @sasha.p/react-router-persistent-state @sasha.p/use-persistent-state
```

Peer dependencies:

| Package                         | Version              |
| ------------------------------- | -------------------- |
| `@sasha.p/use-persistent-state` | `^2.0.0`             |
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
- Empty values (`''`) stay in the URL as `?query=` and read back as `''`.

### Options

`options` are React Router's `NavigateOptions` (the options of `navigate()`) plus `omitDefaults`:

```ts
const [state, setState] = useSearchParamsState(schema, {
  replace: true, // replace the history entry instead of pushing a new one
  state: { from: 'filters' }, // location.state for the navigation
  omitDefaults: true, // no ?page=1 in the URL
});
```

`omitDefaults: true` leaves out fields that equal their default: `setState({ page: 1 })` removes `page` from the URL instead of writing `?page=1`. Reading a missing param gives the default, so the state is the same. Fields without a default are always written. It's off by default; see [Leaving defaults out of the storage](https://github.com/stushurik/use-persistent-state#leaving-defaults-out-of-the-storage) in the core README.

---

## `batch(fn)`

Updates several `useSearchParamsState` hooks in one navigation:

```ts
import { batch } from '@sasha.p/react-router-persistent-state';

const [pagination, setPagination] = useSearchParamsState(paginationSchema);
const [filters, setFilters] = useSearchParamsState(filtersSchema);

const search = (query: string) =>
  batch(() => {
    setPagination({ page: 1 });
    setFilters({ query });
  });
```

Without `batch`, each update is a separate navigation. React Router's `setSearchParams` starts from the params of the component's last render, so when two hooks update in one event, the second navigation drops the first one's params: the URL above would get `query` but lose `page`. Use `batch` whenever one event updates more than one hook. Several updates of the same hook don't need it.

Inside `batch`:

- the updates are applied in one navigation per router, right after `fn` returns, so the URL is up to date when `batch` returns and only one history entry is added;
- later updates win, and so do the navigate options (`replace`, `state`) of the last updated hook;
- nested `batch` calls are applied with the outermost one;
- if `fn` throws, the updates made before the throw are still written, since the state already has them.

Only updates made synchronously inside `fn` are batched: after an `await`, they're applied one by one again. `batch` returns what `fn` returns.

---

## `getPersistedValues(schema, source?)`

Reads the schema's values outside React, e.g. in an event handler, a loader or a test.

```ts
import { getPersistedValues } from '@sasha.p/react-router-persistent-state';

const { page, query } = getPersistedValues(schema);
```

Without `source`, it reads the browser's query string (`document.location.search`). On the server it returns the defaults. That's right for `BrowserRouter` and `createBrowserRouter`. With other routers the query isn't in `document.location.search`, so pass `source`: a search string (with or without `?`) or any object with a `search` field, such as a React Router location.

```ts
// a data router: createHashRouter, createMemoryRouter, ...
getPersistedValues(schema, router.state.location);

// a location from the router, e.g. in a component or a loader
getPersistedValues(schema, location);
getPersistedValues(schema, '?page=2');

// <HashRouter> (/#/list?page=2): the query is in the hash
getPersistedValues(schema, window.location.hash.split('?')[1] ?? '');
```

---

## This package or the core's `useSearchParamsState`?

|                    | `@sasha.p/react-router-persistent-state` | `useSearchParamsState` from `@sasha.p/use-persistent-state` |
| ------------------ | ---------------------------------------- | ----------------------------------------------------------- |
| Router             | React Router 6 / 7                       | none, writes to `window.history`                            |
| Navigation options | React Router's `NavigateOptions`         | `{ replace }`                                               |
| Location source    | the router (works with `MemoryRouter`)   | `window.location`                                           |

Use this package in apps built on React Router, so URL changes go through the router and its loaders, blockers and `useLocation` stay in sync.
