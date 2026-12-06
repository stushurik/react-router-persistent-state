import { $Number, $String } from '@sasha.p/use-persistent-state';
import { act, renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import {
  MemoryRouter,
  useLocation,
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

  describe('emptyValues', () => {
    it("should drop '' from the URL in the legacy mode", () => {
      const { result } = renderWithRouter('/list?query=hats');

      act(() => {
        result.current.hook[1]((prev) => ({ ...prev, query: '' }));
      });

      expect(search(result).has('query')).toBe(false);
      expect(result.current.hook[0].query).toBe('');
    });

    it("should keep '' in the URL in the 'preserve' mode", () => {
      const { result } = renderWithRouter('/list?query=hats', {
        emptyValues: 'preserve',
      });

      act(() => {
        result.current.hook[1]((prev) => ({ ...prev, query: '' }));
      });

      expect(search(result).get('query')).toBe('');
    });

    it("should read '' as a value in the 'preserve' mode", () => {
      const legacy = renderWithRouter('/list?query=');
      const preserve = renderWithRouter('/list?query=', {
        emptyValues: 'preserve',
      });

      expect(legacy.result.current.hook[0].query).toBeNull();
      expect(preserve.result.current.hook[0].query).toBe('');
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

  it("should accept emptyValues: 'preserve'", () => {
    window.history.replaceState(null, '', '/list?query=');

    expect(getPersistedValues(schema)).toEqual({ page: 1, query: null });
    expect(getPersistedValues(schema, { emptyValues: 'preserve' })).toEqual({
      page: 1,
      query: '',
    });
  });
});
