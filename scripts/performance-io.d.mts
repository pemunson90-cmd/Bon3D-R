export function createHash(algorithm: string): {
  update(data: string | Uint8Array): void;
  digest(encoding: 'hex'): string;
};
export function readFileSync(path: string, encoding: 'utf8'): string;
export function writeFileSync(path: string, data: string): void;
export const env: Record<string, string | undefined>;
