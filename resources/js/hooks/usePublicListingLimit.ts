import { useAppStore } from '../store/useAppStore.ts';
import { normalizePublicListingLimits, type PublicListingKey } from '../utils/homepageSections.ts';

export const usePublicListingLimit = (key: PublicListingKey): number => {
  return useAppStore((state) => {
    const metadata = state.bootstrap?.pages?.find((page) => page.slug === 'home-spotlight')?.metadata;
    const configuredLimits = state.bootstrap?.site?.public_listing_limits
      ?? metadata?.public_listing_limits;
    return normalizePublicListingLimits(configuredLimits)[key];
  });
};
