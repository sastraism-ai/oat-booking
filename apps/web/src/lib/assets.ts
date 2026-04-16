const API_URL = (import.meta.env.VITE_API_URL || "").trim();

export const resolveAssetUrl = (value?: string | null) => {
  if (!value) return null;
  if (/^(https?:)?\/\//.test(value) || value.startsWith("data:")) return value;
  if (!value.startsWith("/")) return value;
  if (!API_URL || API_URL.startsWith("/")) return value;

  try {
    return new URL(value, API_URL).toString();
  } catch {
    return value;
  }
};
