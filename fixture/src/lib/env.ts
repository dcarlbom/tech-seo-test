export function getSiteEnv(): string {
  return process.env.SITE_ENV || 'production';
}

export function isProductionDeploy(): boolean {
  return getSiteEnv() === 'prod';
}
