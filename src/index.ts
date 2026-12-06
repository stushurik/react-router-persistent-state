import {
  DataType,
  EmptyValuesOption,
  SchemaFromData,
  InferFromSchema,
  usePersistentState,
  getValues,
} from '@sasha.p/use-persistent-state';
import { useCallback, useRef } from 'react';
import { NavigateOptions, useSearchParams } from 'react-router-dom';

export type SearchParamsStateOptions = NavigateOptions & EmptyValuesOption;

/**
 * `useSearchParamsState` from @sasha.p/use-persistent-state, built on React
 * Router's `useSearchParams`: every schema field is one query param, and
 * updates go through the router's navigation.
 *
 * `options` are React Router's `NavigateOptions` (`replace`, `state`, ...)
 * plus `emptyValues` (see @sasha.p/use-persistent-state).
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
  const { emptyValues, ...navigateOptions } = options ?? {};
  const [searchParams, setSearchParams] = useSearchParams();

  // `save` must stay stable: usePersistentState keeps the `save` it got when
  // the schema keys last changed. The latest router setter and options are
  // read from a ref instead.
  const latestRef = useRef({ setSearchParams, navigateOptions, emptyValues });
  latestRef.current = { setSearchParams, navigateOptions, emptyValues };

  const save = useCallback((data: Record<keyof T, string | undefined>) => {
    const { setSearchParams, navigateOptions, emptyValues } = latestRef.current;

    setSearchParams((current) => {
      const next: Record<string, string | undefined> = {
        ...Object.fromEntries(current),
        ...data,
      };

      // drop missing values; '' is a value only in the 'preserve' mode
      return Object.fromEntries(
        Object.entries(next).filter(
          (entry): entry is [string, string] =>
            entry[1] !== undefined &&
            (emptyValues === 'preserve' || entry[1] !== ''),
        ),
      );
    }, navigateOptions);
  }, []);

  return usePersistentState(
    schema,
    {
      get: searchParams.get.bind(searchParams),
      save,
    },
    { emptyValues },
  );
}

/**
 * Reads the schema's values from the current URL, outside React. Returns the
 * defaults on the server.
 */
export function getPersistedValues<T extends object>(
  schema: SchemaFromData<T>,
  options?: EmptyValuesOption,
): T;
export function getPersistedValues<
  S extends Record<string, DataType<any>>,
  T extends InferFromSchema<S> = InferFromSchema<S>,
>(
  schema: S & { [K in keyof T]: DataType<T[K]> },
  options?: EmptyValuesOption,
): T {
  const aUrlSearchParams = new URLSearchParams(
    typeof document === 'undefined' ? '' : document.location.search,
  );

  return getValues<T>(
    schema,
    { get: (key) => aUrlSearchParams.get(key as string) },
    options,
  );
}
