// Stands in for sample-content.ts outside demo builds; see vite.config.ts.
export const withSamples = (_path: string, get: () => Promise<unknown>) => get()
