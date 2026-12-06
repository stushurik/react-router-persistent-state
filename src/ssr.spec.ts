/**
 * @jest-environment node
 */
import { $Number, $String } from '@sasha.p/use-persistent-state';

import { getPersistedValues } from './index';

it('should return the defaults on the server', () => {
  expect(typeof document).toBe('undefined');
  expect(
    getPersistedValues({ page: $Number({ defaultValue: 1 }), q: $String() }),
  ).toEqual({ page: 1, q: null });
});
