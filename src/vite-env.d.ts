/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_MAIN_APP_URL?: string;
  readonly VITE_USE_CENTRIFUGO?: string;
  readonly VITE_CENTRIFUGO_URL?: string;
  readonly VITE_WHATSAPP_NUMBER?: string;
  readonly VITE_PUBLIC_URL?: string;
  readonly VITE_TUTORIAL_VIDEO_URL?: string;
  readonly VITE_LANDING_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
