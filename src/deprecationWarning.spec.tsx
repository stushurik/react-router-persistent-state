// A separate file: the core logs its legacy-mode warning once per module
// instance, and Jest gives every test file fresh modules.
import { $String } from '@sasha.p/use-persistent-state';
import { renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { SearchParamsStateOptions, useSearchParamsState } from './index';

const LEGACY_WARNING = "[use-persistent-state] The 'legacy' emptyValues mode";

const render = (options?: SearchParamsStateOptions) =>
  renderHook(() => useSearchParamsState({ q: $String() }, options), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter>{children}</MemoryRouter>
    ),
  });

it("should warn about the legacy mode only without emptyValues: 'preserve'", () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const legacyWarnings = () =>
    warn.mock.calls.filter(([message]) =>
      String(message).startsWith(LEGACY_WARNING),
    );

  render({ emptyValues: 'preserve' });
  expect(legacyWarnings()).toHaveLength(0);

  render();
  expect(legacyWarnings()).toHaveLength(1);

  warn.mockRestore();
});
