import base from '../../vitest.config';
const config = { ...base, test: { ...base.test, include: ['test/w1-proof/**/*.proof.ts'], exclude: ['**/node_modules/**'] } };
export default config;
