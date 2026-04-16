export const sanitizeString = (value: string) =>
  value.replace(/\s+/g, " ").trim();
