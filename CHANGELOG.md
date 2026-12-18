# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-18

No breaking changes: without `batch`, updates work as in 1.0.0, and `getPersistedValues` without `source` reads the browser's URL as before.

### Added

- `batch(fn)`: the `useSearchParamsState` updates made inside `fn` are applied in one navigation per router, right after `fn` returns ([#11](https://github.com/stushurik/react-router-persistent-state/pull/11)).
- `getPersistedValues(schema, source?)`: an optional search string or location (such as `router.state.location`) to read from. Use it with `HashRouter`, `MemoryRouter` and memory data routers, whose query isn't in `document.location.search` ([#13](https://github.com/stushurik/react-router-persistent-state/pull/13)).
- `SearchSource` type ([#13](https://github.com/stushurik/react-router-persistent-state/pull/13)).

### Fixed

- When several hooks were updated in one event, only the last update reached the URL, and the other hooks' state no longer matched it. React Router's `setSearchParams` starts from the params of the component's last render, so each navigation dropped the previous one's params. Wrap such updates in `batch` ([#11](https://github.com/stushurik/react-router-persistent-state/pull/11)).
- `getPersistedValues` returned the defaults with `HashRouter`, because the query is in the hash. Pass the hash's query or the router's location as `source` ([#13](https://github.com/stushurik/react-router-persistent-state/pull/13)).

## [1.0.0] - 2026-12-18

Requires `@sasha.p/use-persistent-state` 2.0.0 or newer.

### Upgrading from 0.1.0

1. Update both packages: `npm i @sasha.p/react-router-persistent-state@^1.0.0 @sasha.p/use-persistent-state@^2.0.0`.
2. Remove `emptyValues` from `useSearchParamsState` options and from `getPersistedValues` calls.
3. Check code that relied on `?query=` reading as `null`: it now reads as `''`, as with `emptyValues: 'preserve'` before.

### Added

- The state follows the URL: browser back/forward, `<Link>` and `navigate()` update it. Before, the URL was read on mount only ([#8](https://github.com/stushurik/react-router-persistent-state/pull/8)).
- `omitDefaults` option: fields equal to their default are removed from the URL instead of being written (no `?page=1`). Off by default ([#9](https://github.com/stushurik/react-router-persistent-state/pull/9)).

### Changed

- **BREAKING:** the peer dependency on `@sasha.p/use-persistent-state` is now `^2.0.0` ([#8](https://github.com/stushurik/react-router-persistent-state/pull/8)).
- **BREAKING:** `''` is always a value, as in core 2.0: it's kept in the URL (`?query=`) and read back as `''`. Only a missing param gives the default or `null` ([#8](https://github.com/stushurik/react-router-persistent-state/pull/8)).
- `SearchParamsStateOptions` is now `NavigateOptions & WriteOptions`.
- The ES bundle shrank from 1.1 kB to 0.8 kB.

### Removed

- **BREAKING:** the `emptyValues` option of `useSearchParamsState` and the options argument of `getPersistedValues`. The core no longer has the `'legacy'` mode, so there's nothing to choose ([#8](https://github.com/stushurik/react-router-persistent-state/pull/8)).

## [0.1.0] - 2026-12-06

Requires `@sasha.p/use-persistent-state` 1.1.0 or newer.

### Added

- `emptyValues: 'legacy' | 'preserve'` option for `useSearchParamsState` (next to React Router's `NavigateOptions`) and `getPersistedValues`. With `'preserve'`, `''` is kept in the URL and read back as `''`. Without this option, the core's one-time deprecation warning for the `'legacy'` mode can't be avoided.
- `SearchParamsStateOptions` type (`NavigateOptions & EmptyValuesOption`).
- A README.

### Changed

- The peer dependency on `@sasha.p/use-persistent-state` is now `^1.1.0` (was `>=1.0.5`).
- React Router and `@sasha.p/use-persistent-state` are no longer bundled: the package uses the app's copies. The ES bundle shrank from 56 kB to about 1 kB.
- No runtime dependencies: `lodash.pickby` was removed.
- The package is marked `sideEffects: false`.

### Fixed

- Importing the package with React Router 7 failed: `The requested module 'react-router' does not provide an export named 'UNSAFE_useRouteId'` ([#1](https://github.com/stushurik/react-router-persistent-state/pull/1)).
- TypeScript couldn't find the types with `moduleResolution: "bundler"` (or `node16`) ([#1](https://github.com/stushurik/react-router-persistent-state/pull/1)).
- Fixes in `@sasha.p/use-persistent-state` didn't reach users, because a copy of version 1.0.5 was bundled ([#1](https://github.com/stushurik/react-router-persistent-state/pull/1)).
- `setState` dropped query params that were changed elsewhere after mount ([#2](https://github.com/stushurik/react-router-persistent-state/pull/2)).
- `getPersistedValues` threw during server-side rendering. It now returns the defaults ([#2](https://github.com/stushurik/react-router-persistent-state/pull/2)).
- `state` in `NavigateOptions` lost values that don't survive a JSON round trip, such as `Date` ([#2](https://github.com/stushurik/react-router-persistent-state/pull/2)).
- Crash in browsers without Iterator helpers (before Chrome 122 and Safari 18.4) ([#2](https://github.com/stushurik/react-router-persistent-state/pull/2)).

## [0.0.1] - 2025-09-23

Initial release.

[1.1.0]: https://github.com/stushurik/react-router-persistent-state/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/stushurik/react-router-persistent-state/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/stushurik/react-router-persistent-state/compare/ac156f9...v0.1.0
[0.0.1]: https://github.com/stushurik/react-router-persistent-state/tree/ac156f9
