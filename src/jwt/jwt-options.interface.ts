export interface JwtOptions {
  header: {
    typ: 'JWT';
    alg: 'RS256'; // the only algorithm JwtService implements
    kid?: string;
  };
  claims: { iss: string; aud: string };
  ttlSeconds: number;
  privateKey: string;
}
