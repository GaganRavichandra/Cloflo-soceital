declare module "node:crypto" {
  export function createHash(algorithm: string): {
    update(data: string): { digest(encoding: "hex"): string };
  };
  export function createHmac(algorithm: string, key: string): {
    update(data: string): { digest(encoding: "hex"): string };
  };
  export function randomBytes(size: number): {
    toString(encoding: "hex"): string;
  };
  export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean;
}

declare const process: {
  env: Record<string, string | undefined>;
  exit(code?: number): never;
};

declare const Buffer: {
  from(input: string, encoding?: string): Uint8Array;
};
