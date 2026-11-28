import axios, { AxiosError } from 'axios';
import { useAuth } from '@/store/auth';

export const API_URL = import.meta.env.VITE_API_URL || '/api';
export const FILES_URL = import.meta.env.VITE_FILES_URL ?? '';

export const api = axios.create({ baseURL: API_URL, timeout: 30_000 });

api.interceptors.request.use((config) => {
  const token = useAuth.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    if (error.response?.status === 401 && useAuth.getState().token) {
      useAuth.getState().logout();
      if (!location.pathname.startsWith('/login')) {
        location.href = `/login?expired=1&next=${encodeURIComponent(location.pathname)}`;
      }
    }
    return Promise.reject(error);
  },
);

/** Extrae un mensaje legible de un error de la API. */
export function errorMessage(err: unknown, fallback = 'Ocurrió un error inesperado'): string {
  const e = err as AxiosError<{ message?: string | string[] }>;
  if (!e?.response) return e?.message === 'Network Error' ? 'No se pudo conectar con el servidor' : fallback;
  const msg = e.response.data?.message;
  if (Array.isArray(msg)) return msg[0];
  return msg || fallback;
}

/** Resuelve la URL de un archivo (subido al backend, externo o de /public). */
export function mediaUrl(url?: string | null): string {
  if (!url) return '/placeholder-property.svg';
  if (url.startsWith('/uploads')) return `${FILES_URL}${url}`;
  return url;
}

export async function uploadFile(file: File, isPrivate = false): Promise<{ url?: string; key?: string }> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post(isPrivate ? '/uploads/private' : '/uploads', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

/** Descarga un archivo privado (solo ADMIN) como URL local de objeto. */
export async function privateFileUrl(key: string): Promise<string> {
  const name = key.replace(/^private\//, '');
  const { data } = await api.get(`/uploads/private/${name}`, { responseType: 'blob' });
  return URL.createObjectURL(data);
}

/** Elimina claves vacías antes de enviar filtros como query string. */
export function cleanParams<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false),
  ) as Partial<T>;
}
