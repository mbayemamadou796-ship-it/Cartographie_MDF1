import { AppSettings } from '../types';

export const SETTINGS_STORAGE_KEY = 'mbok_de_france_app_settings_v1';
const SETTINGS_EVENT_NAME = 'mdf_settings_updated';
const SETTINGS_CHANNEL_NAME = 'mdf_settings_channel';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  appName: 'MDF Connect',
  associationName: 'Mbok de France',
  tagline: 'Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France.',
  defaultCountry: 'France',
  mapDefaultZoom: 6
};

interface StoredAppSettings extends AppSettings {
  _userSaved?: boolean;
}

export const SettingsService = {
  getSettings: (): AppSettings => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoredAppSettings>;
        const appName =
          !parsed.appName || (!parsed._userSaved && parsed.appName === 'Cartographie MDF')
            ? DEFAULT_APP_SETTINGS.appName
            : parsed.appName;
        const tagline =
          typeof parsed.tagline === 'string' && parsed.tagline.trim().length > 0
            ? parsed.tagline
            : typeof parsed.tagline === 'string' && parsed._userSaved
            ? parsed.tagline
            : DEFAULT_APP_SETTINGS.tagline;

        return {
          appName,
          associationName: parsed.associationName || DEFAULT_APP_SETTINGS.associationName,
          tagline,
          defaultCountry: parsed.defaultCountry || DEFAULT_APP_SETTINGS.defaultCountry,
          mapDefaultZoom:
            typeof parsed.mapDefaultZoom === 'number' && !Number.isNaN(parsed.mapDefaultZoom)
              ? parsed.mapDefaultZoom
              : DEFAULT_APP_SETTINGS.mapDefaultZoom,
          logoUrl: parsed.logoUrl
        };
      }
    } catch {}
    return { ...DEFAULT_APP_SETTINGS };
  },

  saveSettings: (updates: Partial<AppSettings>): AppSettings => {
    const current = SettingsService.getSettings();
    const merged: AppSettings = {
      ...current,
      ...updates,
      appName:
        updates.appName !== undefined
          ? updates.appName.trim() || DEFAULT_APP_SETTINGS.appName
          : current.appName,
      associationName:
        updates.associationName !== undefined
          ? updates.associationName.trim() || DEFAULT_APP_SETTINGS.associationName
          : current.associationName,
      tagline: updates.tagline !== undefined ? updates.tagline.trim() : current.tagline
    };

    const toStore: StoredAppSettings = {
      ...merged,
      _userSaved: true
    };

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(toStore));
    } catch {}

    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent(SETTINGS_EVENT_NAME, { detail: merged }));
      } catch {}
    }

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
        channel.postMessage(merged);
        channel.close();
      } catch {}
    }

    return merged;
  },

  subscribe: (callback: (settings: AppSettings) => void): (() => void) => {
    const handleEvent = () => {
      callback(SettingsService.getSettings());
    };

    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === SETTINGS_STORAGE_KEY) {
        callback(SettingsService.getSettings());
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
        channel.onmessage = () => {
          callback(SettingsService.getSettings());
        };
      } catch {}
    }

    if (typeof window !== 'undefined') {
      window.addEventListener(SETTINGS_EVENT_NAME, handleEvent);
      window.addEventListener('storage', handleStorage);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener(SETTINGS_EVENT_NAME, handleEvent);
        window.removeEventListener('storage', handleStorage);
      }
      if (channel) {
        try {
          channel.close();
        } catch {}
      }
    };
  }
};
