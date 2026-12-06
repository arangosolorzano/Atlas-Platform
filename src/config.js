// App branding and endpoints. Override per deployment via .env (see .env.example).
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Atlas';
export const ORG_NAME = import.meta.env.VITE_ORG_NAME || '';
export const APP_TAGLINE = 'Space Inventory';
export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
