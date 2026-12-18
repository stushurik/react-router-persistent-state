import { $Number, $String } from '@sasha.p/use-persistent-state';
import { act, renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import {
  createMemoryRouter,
  HashRouter,
  MemoryRouter,
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from 'react-router-dom';

import {
  getPersistedValues,
  SearchParamsStateOptions,
  useSearchParamsState,
} from './index';

const schema = {
  page: $Number({ defaultValue: 1 }),
  query: $String(),
};

const renderWithRouter = (url: string, options?: SearchParamsStateOptions) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );

  return renderHook(
    () => ({
      hook: useSearchParamsState(schema, options),
      location: useLocation(),
      navigate: useNavigate(),
      navigationType: useNavigationType(),
      searchParams: useSearchParams(),
    }),
    { wrapper },
  );
};

const search = (result: { current: { location: { search: string } } }) =>
  new URLSearchParams(result.current.location.search);

describe('useSearchParamsState', () => {
  it('should read the initial state from the URL', () => {
    const { result } = renderWithRouter('/list?page=3&query=shoes');

    expect(result.current.hook[0]).toEqual({ page: 3, query: 'shoes' });
  });

  it('should fall back to defaults', () => {
    const { result } = renderWithRouter('/list');

    expect(result.current.hook[0]).toEqual({ page: 1, query: null });
  });

  it('should write the state to the URL through the router', () => {
    const { result } = renderWithRouter('/list?other=1');

    act(() => {
      result.current.hook[1]((prev) => ({ ...prev, page: 2, query: 'hats' }));
    });

    expect(result.current.hook[0]).toEqual({ page: 2, query: 'hats' });
    expect(result.current.location.pathname).toBe('/list');
    expect(Object.fromEntries(search(result))).toEqual({
      other: '1',
      page: '2',
      query: 'hats',
    });
    expect(result.current.navigationType).toBe('PUSH');
  });

  it('should remove fields that are null', () => {
    const { result } = renderWithRouter('/list?page=2&query=hats');

    act(() => {
      result.current.hook[1]((prev) => ({ ...prev, query: null }));
    });

    expect(search(result).has('query')).toBe(false);
  });

  it('should pass NavigateOptions to the router', () => {
    const { result } = renderWithRouter('/list', {
      replace: true,
      state: { from: 'test' },
    });

    act(() => {
      result.current.hook[1]({ page: 2 });
    });

    expect(result.current.navigationType).toBe('REPLACE');
    expect(result.current.location.state).toEqual({ from: 'test' });
  });

  it('should keep query params changed elsewhere after mount', () => {
    const { result } = renderWithRouter('/list?page=1');

    act(() => {
      result.current.searchParams[1]((current) => {
        current.set('other', 'x');
        return current;
      });
    });
    act(() => {
      result.current.hook[1]((prev) => ({ ...prev, page: 2 }));
    });

    expect(Object.fromEntries(search(result))).toEqual({
      other: 'x',
      page: '2',
    });
  });

  describe('empty values', () => {
    it("should keep '' in the URL", () => {
      const { result } = renderWithRouter('/list?query=hats');

      act(() => {
        result.current.hook[1]((prev) => ({ ...prev, query: '' }));
      });

      expect(search(result).get('query')).toBe('');
      expect(result.current.hook[0].query).toBe('');
    });

    it("should read '' as a value", () => {
      const { result } = renderWithRouter('/list?query=');

      expect(result.current.hook[0].query).toBe('');
    });
  });

  describe('omitDefaults', () => {
    it('should write default values by default', () => {
      const { result } = renderWithRouter('/list?page=2');

      act(() => {
        result.current.hook[1]({ page: 1 });
      });

      expect(search(result).get('page')).toBe('1');
    });

    it('should remove default values from the URL', () => {
      const { result } = renderWithRouter('/list?page=2&other=x', {
        omitDefaults: true,
      });

      act(() => {
        result.current.hook[1]({ page: 1, query: 'hats' });
      });

      expect(Object.fromEntries(search(result))).toEqual({
        other: 'x',
        query: 'hats',
      });
      expect(result.current.hook[0]).toEqual({ page: 1, query: 'hats' });
    });

    it('should still pass NavigateOptions to the router', () => {
      const { result } = renderWithRouter('/list', {
        omitDefaults: true,
        state: { from: 'test' },
      });

      act(() => {
        result.current.hook[1]({ page: 2 });
      });

      expect(search(result).get('page')).toBe('2');
      expect(result.current.location.state).toEqual({ from: 'test' });
    });
  });

  describe('navigation', () => {
    it('should follow navigate() to new query params', () => {
      const { result } = renderWithRouter('/list?page=2');

      act(() => {
        result.current.navigate('/list?page=5&query=hats');
      });

      expect(result.current.hook[0]).toEqual({ page: 5, query: 'hats' });
    });

    it('should follow back and forward', () => {
      const { result } = renderWithRouter('/list?page=1');

      act(() => {
        result.current.hook[1]({ page: 2 });
      });
      act(() => {
        result.current.navigate(-1);
      });

      expect(search(result).get('page')).toBe('1');
      expect(result.current.hook[0]).toEqual({ page: 1, query: null });

      act(() => {
        result.current.navigate(1);
      });

      expect(result.current.hook[0]).toEqual({ page: 2, query: null });
    });

    it('should reset to defaults when the params are removed', () => {
      const { result } = renderWithRouter('/list?page=3&query=hats');

      act(() => {
        result.current.navigate('/list');
      });

      expect(result.current.hook[0]).toEqual({ page: 1, query: null });
    });
  });
});

describe('getPersistedValues', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('should read the values from the current URL', () => {
    window.history.replaceState(null, '', '/list?page=4&query=shoes');

    expect(getPersistedValues(schema)).toEqual({ page: 4, query: 'shoes' });
  });

  it('should read a given search string, with or without "?"', () => {
    window.history.replaceState(null, '', '/list?page=4');

    expect(getPersistedValues(schema, '?page=2&query=hats')).toEqual({
      page: 2,
      query: 'hats',
    });
    expect(getPersistedValues(schema, 'page=3')).toEqual({
      page: 3,
      query: null,
    });
    expect(getPersistedValues(schema, '')).toEqual({ page: 1, query: null });
  });

  it("should read a router's location", () => {
    const router = createMemoryRouter([{ path: '/list', element: null }], {
      initialEntries: ['/list?page=5&query=hats'],
    });

    expect(getPersistedValues(schema, router.state.location)).toEqual({
      page: 5,
      query: 'hats',
    });
  });

  it("should read HashRouter's query from the hash", () => {
    window.history.replaceState(null, '', '/#/list?page=6&query=hats');

    const { result } = renderHook(
      () => ({
        hook: useSearchParamsState(schema),
        location: useLocation(),
      }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <HashRouter>{children}</HashRouter>
        ),
      },
    );
    const fromHash = window.location.hash.split('?')[1] ?? '';

    expect(result.current.hook[0]).toEqual({ page: 6, query: 'hats' });
    // the browser's query string is empty: only the hash has the params
    expect(getPersistedValues(schema)).toEqual({ page: 1, query: null });
    expect(getPersistedValues(schema, fromHash)).toEqual(
      result.current.hook[0],
    );
    expect(getPersistedValues(schema, result.current.location)).toEqual(
      result.current.hook[0],
    );
  });
});
