interface ImportMetaEnv {
  readonly VITE_RUNTIME_URL?: string;
  readonly VITE_RUNTIME_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
