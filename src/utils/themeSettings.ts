export function normalizePublicPageTitleSettings(value: unknown): object {
  let settings = value;

  if (typeof settings === 'string') {
    try {
      settings = JSON.parse(settings);
    } catch {
      throw new Error('Public page title settings contain invalid JSON.');
    }
  }

  if (settings === null || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new Error('Public page title settings must be an object.');
  }

  return settings;
}
