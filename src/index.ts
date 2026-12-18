import {
  DataType,
  SchemaFromData,
  InferFromSchema,
  usePersistentState,
  getValues,
  WriteOptions,
} from '@sasha.p/use-persistent-state';
import { NavigateOptions, useSearchParams } from 'react-router-dom';

export type SearchParamsStateOptions = NavigateOptions & WriteOptions;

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

  // usePersistentState always calls the latest `save`, so it doesn't need to
  // be stable. The functional update merges into the router's current params,
  // so params changed elsewhere since this render are kept.
  const save = (data: Record<keyof T, string | undefined>) => {
    setSearchParams((current) => {
      const next: Record<string, string | undefined> = {
        ...Object.fromEntries(current),
        ...data,
      };

      // drop missing values; '' is a value and stays in the URL
      return Object.fromEntries(
        Object.entries(next).filter(
          (entry): entry is [string, string] => entry[1] !== undefined,
        ),
      );
    }, navigateOptions);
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
 * Reads the schema's values from the current URL, outside React. Returns the
 * defaults on the server.
 */
export function getPersistedValues<T extends object>(
  schema: SchemaFromData<T>,
): T;
export function getPersistedValues<
  S extends Record<string, DataType<any>>,
  T extends InferFromSchema<S> = InferFromSchema<S>,
>(schema: S & { [K in keyof T]: DataType<T[K]> }): T {
  const aUrlSearchParams = new URLSearchParams(
    typeof document === 'undefined' ? '' : document.location.search,
  );

  return getValues<T>(schema, {
    get: (key) => aUrlSearchParams.get(key as string),
  });
}
