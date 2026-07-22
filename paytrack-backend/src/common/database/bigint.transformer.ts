import { ValueTransformer } from 'typeorm';

// Postgres BIGINT comes back from pg as a string (values can exceed JS's
// safe integer range). Amounts here are paise, well under that range, so
// it's safe to convert to number for easy arithmetic in the app layer.
export const bigintTransformer: ValueTransformer = {
  to: (value?: number) => value,
  from: (value?: string) => (value === null || value === undefined ? value : parseInt(value, 10)),
};
