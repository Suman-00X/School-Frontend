/* How many of `keys` have an error, for FormTab.errors */
export const errorCount = (errors: Record<string, string>, keys: readonly string[]) =>
  keys.filter(k => errors[k]).length;
