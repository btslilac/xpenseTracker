declare module 'node:assert/strict' {
  const assertFn: any;
  export default assertFn;
}
declare module 'node:test' {
  export function test(name: string, fn: () => void | Promise<void>): void;
  export default test;
}
declare module 'node:fs' {
  const fsMod: any;
  export default fsMod;
}
declare module 'node:path' {
  const pathMod: any;
  export default pathMod;
}
