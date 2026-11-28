/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_FILES_URL: string;
  readonly VITE_MAP_LAT: string;
  readonly VITE_MAP_LNG: string;
  readonly VITE_APP_NAME: string;
  readonly VITE_MAP_TILES?: string;
  readonly VITE_MAP_ATTRIBUTION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
