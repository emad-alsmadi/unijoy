const NEXT_ENTRYPOINTS = new Set(['next/server', 'next/navigation', 'next/headers']);

export async function resolve(specifier, context, nextResolve) {
  if (NEXT_ENTRYPOINTS.has(specifier)) {
    return nextResolve(`${specifier}.js`, context);
  }
  return nextResolve(specifier, context);
}
