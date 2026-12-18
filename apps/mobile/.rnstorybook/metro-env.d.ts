declare interface NodeRequire {
  context(
    path: string,
    recursive?: boolean,
    filter?: RegExp,
    mode?: 'sync' | 'eager' | 'weak' | 'lazy' | 'lazy-once',
  ): {
    keys(): string[];
    <T>(id: string): T;
    resolve(id: string): string;
    id: string;
  };
}
