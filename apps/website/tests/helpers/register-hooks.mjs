// Loaded with `node --import ./tests/helpers/register-hooks.mjs --test ...`
//
// The `next` package has no "exports" map, so in native ESM a bare import like
// `next/server` (as used by middleware.ts) must be resolved to `next/server.js`.
// Next's own bundler does this automatically; Node's test runner needs this hook.
import { register } from 'node:module';

register('./next-resolve-hook.mjs', import.meta.url);
