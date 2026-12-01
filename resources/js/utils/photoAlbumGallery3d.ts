export interface PhotoAlbumGallery3DSettings {
  autoplay: boolean;
  autoplayInterval: number;
  transitionSpeed: number;
  pauseOnHover: boolean;
  visibleSideCards: number;
  showArrows: boolean;
  showDots: boolean;
  showCounter: boolean;
  showCaptions: boolean;
  lightbox: boolean;
  loop: boolean;
  cardWidth: number;
  gap: number;
  sideScale: number;
  sideOpacity: number;
  sideBlur: number;
  curve: number;
  perspective: number;
}

export const DEFAULT_PHOTO_ALBUM_GALLERY3D_SETTINGS: PhotoAlbumGallery3DSettings = {
  autoplay: true,
  autoplayInterval: 3000,
  transitionSpeed: 700,
  pauseOnHover: true,
  visibleSideCards: 2,
  showArrows: true,
  showDots: true,
  showCounter: true,
  showCaptions: true,
  lightbox: true,
  loop: true,
  cardWidth: 420,
  gap: 32,
  sideScale: 0.82,
  sideOpacity: 0.68,
  sideBlur: 0,
  curve: 18,
  perspective: 1200,
};
