export const API_BASE_URL =
  // Expo public env var (recommended)
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  // Fallback for local dev
  "https://treenav-admin.vercel.app";

export const STATISTICS_API_BASE_URL =
  process.env.EXPO_PUBLIC_STATISTICS_API_BASE_URL ??
  "https://statistics-treenav.vercel.app";
