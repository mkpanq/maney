// Interfaces don't exist at runtime, so Nest injects by this token instead.
export const TOKEN_PROVIDER = Symbol('TOKEN_PROVIDER');

export interface TokenProvider {
  getToken(): string | Promise<string>;
}
