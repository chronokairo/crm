declare const express: { (): { use: (path: string, handler: unknown) => void; listen: (port: number, cb?: () => void) => void }; json: () => unknown; Router: () => unknown; };
export default express;
export type Request = { body: unknown; params: Record<string, string>; query: Record<string, string>; };
export type Response = { json: (data: unknown) => void; status: (code: number) => Response; send: (data: unknown) => void; };