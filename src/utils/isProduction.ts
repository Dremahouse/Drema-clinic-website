export const isProduction = (): boolean => {
  return process.env.VERCEL_ENV === 'production';
};
