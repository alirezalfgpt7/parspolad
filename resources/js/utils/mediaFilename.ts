export interface MediaFilenameParts {
  filename: string;
  name: string;
  extension: string;
}

export function getMediaFilenameParts(name: string, extension?: string | null): MediaFilenameParts {
  const basename = name.trim().split(/[\\/]/).pop() || 'image';
  const resolvedExtension = extension?.trim().replace(/^\.+/, '') || basename.match(/\.([^.]+)$/)?.[1] || '';
  const suffix = resolvedExtension ? `.${resolvedExtension}` : '';
  const includesExtension = suffix && basename.toLowerCase().endsWith(suffix.toLowerCase());
  const filename = includesExtension ? basename : `${basename}${suffix}`;

  return {
    filename,
    name: includesExtension ? basename.slice(0, -suffix.length) : basename,
    extension: suffix,
  };
}
