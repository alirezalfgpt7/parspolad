import { describe, expect, it } from 'vitest';
import { getMediaFilenameParts } from './mediaFilename.ts';

describe('media filename display', () => {
  it('keeps the extension visible and adds it to the download name when needed', () => {
    expect(getMediaFilenameParts('a/very-long-image-name', 'jpg')).toEqual({
      filename: 'very-long-image-name.jpg',
      name: 'very-long-image-name',
      extension: '.jpg',
    });
    expect(getMediaFilenameParts('image.JPG', 'jpg')).toEqual({
      filename: 'image.JPG',
      name: 'image',
      extension: '.jpg',
    });
  });
});
