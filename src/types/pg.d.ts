export declare class Pool { constructor(config: unknown); query(text: string, params?: unknown[]): Promise<{ rows: unknown[] }>; end(): Promise<void>; }
declare const createPool: () => Pool;
export { createPool };