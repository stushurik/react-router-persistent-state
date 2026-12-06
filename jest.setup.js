// Some tests use the default (deprecated) 'legacy' emptyValues mode of
// @sasha.p/use-persistent-state on purpose. Keep its one-time deprecation
// warning out of the test output.
const originalWarn = console.warn;

console.warn = (...args) => {
  if (
    typeof args[0] === 'string' &&
    args[0].startsWith("[use-persistent-state] The 'legacy' emptyValues mode")
  ) {
    return;
  }

  originalWarn(...args);
};
