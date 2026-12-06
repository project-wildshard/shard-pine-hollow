// Compile Pine's clock director in Node's native compiler/Response realm, as its product does (output.ts clockDirector).
// WASM-HOST H13: the director is an ABI v2 numeric script, compiled by the build's `compileNumericScript`.
// oxlint-disable-next-line import/no-nodejs-modules -- Read the same author source the product compiles.
import { readFileSync } from 'node:fs';
import { compileNumericScriptV2 } from '@wildshard/sdk/numericScriptV2';
import { hashImmutableBytes } from '@wildshard/sdk/immutable';

const bytes = await compileNumericScriptV2('director', { 'director.ts': readFileSync('src/behaviour/director.as', 'utf8') }, { pages: 1 });
process.stdout.write(JSON.stringify({ module: hashImmutableBytes(bytes), bytes: Buffer.from(bytes).toString('base64') }));
