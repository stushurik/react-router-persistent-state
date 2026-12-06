# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

[0.1.0]: https://github.com/stushurik/react-router-persistent-state/compare/ac156f9...v0.1.0
[0.0.1]: https://github.com/stushurik/react-router-persistent-state/tree/ac156f9
