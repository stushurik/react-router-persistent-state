import { $Number, $String } from '@sasha.p/use-persistent-state';
import { act, renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import {
  MemoryRouter,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom';

import { batch, SearchParamsStateOptions, useSearchParamsState } from './index';

const pageSchema = { page: $Number({ defaultValue: 1 }) };
const querySchema = { query: $String() };

const wrapper = ({ children }: { children: ReactNode }) => (
  <MemoryRouter initialEntries={['/list?other=x']}>{children}</MemoryRouter>
);

const renderTwoHooks = (
  pageOptions?: SearchParamsStateOptions,
  queryOptions?: SearchParamsStateOptions,
) =>
  renderHook(
    () => ({
      pages: useSearchParamsState(pageSchema, pageOptions),
      filters: useSearchParamsState(querySchema, queryOptions),
      location: useLocation(),
      navigate: useNavigate(),
      navigationType: useNavigationType(),
    }),
    { wrapper },
  );

const params = (result: { current: { location: { search: string } } }) =>
  Object.fromEntries(new URLSearchParams(result.current.location.search));

describe('batch', () => {
  it('should apply the updates of several hooks in one navigation', () => {
    const { result } = renderTwoHooks();

    act(() => {
      batch(() => {
        result.current.pages[1]({ page: 2 });
        result.current.filters[1]({ query: 'hats' });
      });
    });

    expect(params(result)).toEqual({ other: 'x', page: '2', query: 'hats' });
    expect(result.current.pages[0]).toEqual({ page: 2 });
    expect(result.current.filters[0]).toEqual({ query: 'hats' });
  });

  it('should create one history entry', () => {
    const { result } = renderTwoHooks();

    act(() => {
      batch(() => {
        result.current.pages[1]({ page: 2 });
        result.current.filters[1]({ query: 'hats' });
      });
    });
    act(() => {
      result.current.navigate(-1);
    });

    expect(params(result)).toEqual({ other: 'x' });
    expect(result.current.pages[0]).toEqual({ page: 1 });
    expect(result.current.filters[0]).toEqual({ query: null });
  });

  it('should apply several updates of one hook in order', () => {
    const { result } = renderTwoHooks();

    act(() => {
      batch(() => {
        result.current.pages[1]((prev) => ({ page: prev.page + 1 }));
        result.current.pages[1]((prev) => ({ page: prev.page + 1 }));
      });
    });

    expect(params(result)).toEqual({ other: 'x', page: '3' });
  });

  it('should use the navigate options of the last update', () => {
    const { result } = renderTwoHooks(undefined, { replace: true });

    act(() => {
      batch(() => {
        result.current.pages[1]({ page: 2 });
        result.current.filters[1]({ query: 'hats' });
      });
    });

    expect(result.current.navigationType).toBe('REPLACE');
  });

  it('should return what the function returns', () => {
    expect(batch(() => 42)).toBe(42);
  });

  it('should flush nested batches with the outermost one', () => {
    const { result } = renderTwoHooks();

    act(() => {
      batch(() => {
        batch(() => {
          result.current.pages[1]({ page: 2 });
        });
        expect(params(result)).toEqual({ other: 'x' });
        result.current.filters[1]({ query: 'hats' });
      });
    });

    expect(params(result)).toEqual({ other: 'x', page: '2', query: 'hats' });
  });

  it('should still write the updates made before a throw', () => {
    const { result } = renderTwoHooks();

    act(() => {
      expect(() =>
        batch(() => {
          result.current.pages[1]({ page: 2 });
          throw new Error('boom');
        }),
      ).toThrow('boom');
    });

    expect(params(result)).toEqual({ other: 'x', page: '2' });
  });

  it('should write updates made after the batch right away', () => {
    const { result } = renderTwoHooks();

    act(() => {
      batch(() => {
        result.current.pages[1]({ page: 2 });
      });
    });
    act(() => {
      result.current.filters[1]({ query: 'hats' });
    });

    expect(params(result)).toEqual({ other: 'x', page: '2', query: 'hats' });
  });
});
