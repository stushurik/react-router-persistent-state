import {
  DataType,
  SchemaFromData,
  InferFromSchema,
  usePersistentState,
  getValues,
  WriteOptions,
} from '@sasha.p/use-persistent-state';
import {
  Location,
  NavigateOptions,
  SetURLSearchParams,
  useLocation,
  useSearchParams,
} from 'react-router-dom';

export type SearchParamsStateOptions = NavigateOptions & WriteOptions;

type Params = Record<string, string | undefined>;

interface PendingWrite {
  data: Params;
  options: NavigateOptions;
  setSearchParams: SetURLSearchParams;
}

const write = (
  setSearchParams: SetURLSearchParams,
  data: Params,
  options: NavigateOptions,
) => {
  // the functional update merges into the router's current params, so params
  // changed elsewhere since this render are kept
  setSearchParams((current) => {
    const next: Params = { ...Object.fromEntries(current), ...data };

    // drop missing values; '' is a value and stays in the URL
    return Object.fromEntries(
      Object.entries(next).filter(
        (entry): entry is [string, string] => entry[1] !== undefined,
      ),
    );
  }, options);
};

// Writes collected inside `batch()`, per location. Every component of a
// router renders with the same `location` object, so the hooks of one router
// share an entry, and hooks of different routers don't.
let pendingWrites: Map<Location, PendingWrite> | null = null;

/**
 * Runs `fn` and applies the `useSearchParamsState` updates made inside it in
 * one navigation per router, right after `fn` returns:
 *
 * ```ts
 * batch(() => {
 *   setPagination({ page: 1 });
 *   setFilters({ query: 'shoes' });
 * });
 * ```
 *
 * Without it, each update is a separate navigation that starts from the
 * params of its own render, so when several hooks update in one event, the
 * last navigation drops the others' params. Later updates and navigate
 * options win over earlier ones. Only updates made synchronously inside `fn`
 * are batched: after an `await`, they're applied one by one again. Returns
 * what `fn` returns.
 */
export function batch<R>(fn: () => R): R {
  if (pendingWrites) return fn();

  const writes = new Map<Location, PendingWrite>();
  pendingWrites = writes;

  try {
    return fn();
  } finally {
    // also after a throw: the state was already updated, so the URL follows it
    pendingWrites = null;
    writes.forEach(({ setSearchParams, data, options }) =>
      write(setSearchParams, data, options),
    );
  }
}

/**
 * `useSearchParamsState` from @sasha.p/use-persistent-state, built on React
 * Router's `useSearchParams`: every schema field is one query param, and
 * updates go through the router's navigation. The state follows the URL when
 * it changes elsewhere (back/forward, `<Link>`, `navigate()`).
 *
 * `options` are React Router's `NavigateOptions` (`replace`, `state`, ...)
 * plus `omitDefaults` (see @sasha.p/use-persistent-state).
 */
export function useSearchParamsState<T extends object>(
  schema: SchemaFromData<T>,
  options?: SearchParamsStateOptions,
): ReturnType<typeof usePersistentState<T>>;
export function useSearchParamsState<
  S extends Record<string, DataType<any, unknown>>,
  T extends InferFromSchema<S> = InferFromSchema<S>,
>(
  schema: S & { [K in keyof T]: DataType<T[K], unknown> },
  options?: SearchParamsStateOptions,
): ReturnType<typeof usePersistentState> {
  const { omitDefaults, ...navigateOptions } = options ?? {};
  const [searchParams, setSearchParams] = useSearchParams();

  const location = useLocation();

  // usePersistentState always calls the latest `save`, so it doesn't need to
  // be stable
  const save = (data: Record<keyof T, string | undefined>) => {
    if (!pendingWrites) {
      write(setSearchParams, data, navigateOptions);
      return;
    }

    const pending = pendingWrites.get(location);

    if (pending) {
      Object.assign(pending.data, data);
      Object.assign(pending.options, navigateOptions);
    } else {
      pendingWrites.set(location, {
        data: { ...data },
        options: { ...navigateOptions },
        setSearchParams,
      });
    }
  };

  return usePersistentState(
    schema,
    {
      get: searchParams.get.bind(searchParams),
      save,
    },
    { omitDefaults },
  );
}

/**
 * Where `getPersistedValues` reads the query from: a search string (with or
 * without the leading `?`), or any object with a `search` field, such as a
 * React Router location (`router.state.location`, `useLocation()`).
 */
export type SearchSource = string | { search: string };

const toSearch = (source: SearchSource | undefined) => {
  if (typeof source === 'string') return source;
  if (source) return source.search;

  // the browser's URL; nothing on the server
  return typeof document === 'undefined' ? '' : document.location.search;
};

/**
 * Reads the schema's values outside React.
 *
 * By default it reads the browser's URL (`document.location.search`), and on
 * the server it returns the defaults. Pass `source` when the router's location
 * isn't the browser's query string: with `HashRouter` (the query is in the
 * hash), `MemoryRouter`, or a data router (`router.state.location`).
 */
export function getPersistedValues<T extends object>(
  schema: SchemaFromData<T>,
  source?: SearchSource,
): T;
export function getPersistedValues<
  S extends Record<string, DataType<any>>,
  T extends InferFromSchema<S> = InferFromSchema<S>,
>(schema: S & { [K in keyof T]: DataType<T[K]> }, source?: SearchSource): T {
  // URLSearchParams drops a leading '?'
  const aUrlSearchParams = new URLSearchParams(toSearch(source));

  return getValues<T>(schema, {
    get: (key) => aUrlSearchParams.get(key as string),
  });
}
