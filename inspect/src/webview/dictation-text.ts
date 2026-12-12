export const withDictated = (before: string, spoken: string): string => {
  if (!spoken) {
    return before;
  }
  if (!before || /\s$/.test(before)) {
    return before + spoken;
  }
  return `${before} ${spoken}`;
};
