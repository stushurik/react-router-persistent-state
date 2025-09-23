import {
  DataType,
  SchemaFromData,
  InferFromSchema,
  usePersistentState,
  getValues,
} from '@sasha.p/use-persistent-state';
import pickBy from 'lodash.pickby';
import { useCallback } from 'react';
import { NavigateOptions, useSearchParams } from 'react-router-dom';

export function useSearchParamsState<T extends object>(
  schema: SchemaFromData<T>,
  options?: NavigateOptions,
): ReturnType<typeof usePersistentState<T>>;
export function useSearchParamsState<
  S extends Record<string, DataType<any, unknown>>,
  T extends InferFromSchema<S> = InferFromSchema<S>,
>(
  schema: S & { [K in keyof T]: DataType<T[K], unknown> },
  options?: NavigateOptions,
): ReturnType<typeof usePersistentState> {
  const [searchParams, setSearchParams] = useSearchParams();

  const optionsAsStr = JSON.stringify(options || {});

  const save = useCallback(
    (data: Record<keyof T, string | undefined>) => {
      setSearchParams((current) => {
        const params = current
          .entries()
          .reduce<Record<string, string>>((acc, [key, val]) => {
            acc[key] = val;
            return acc;
          }, {});

        return pickBy({ ...params, ...data }, Boolean);
      }, JSON.parse(optionsAsStr));
    },
    [optionsAsStr, setSearchParams],
  );

  return usePersistentState(schema, {
    get: searchParams.get.bind(searchParams),
    save,
  });
}

export function getPersistedValues<T extends object>(
  schema: SchemaFromData<T>,
): T;
export function getPersistedValues<
  S extends Record<string, DataType<any>>,
  T extends InferFromSchema<S> = InferFromSchema<S>,
>(schema: S & { [K in keyof T]: DataType<T[K]> }): T {
  const aUrlSearchParams = new URLSearchParams(document.location.search);

  return getValues<T>(schema, {
    get: (key) => aUrlSearchParams.get(key as string),
  });
}
