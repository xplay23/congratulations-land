export const PHOTO_ALBUM_LIMITS = { minPhotos: 5, maxPhotos: 15 } as const;

export const PHOTO_ALBUM_TARIFF = {
  assemblyPriceUah: 49,
  perPhotoPriceUah: 50,
} as const;

export type PhotoAlbumTariff = { assemblyPriceUah: number; perPhotoPriceUah: number };

export function quotePhotoAlbum(count: number, tariff: PhotoAlbumTariff): number {
  if (
    !Number.isInteger(count) ||
    count < PHOTO_ALBUM_LIMITS.minPhotos ||
    count > PHOTO_ALBUM_LIMITS.maxPhotos
  ) {
    throw new RangeError("Invalid album size");
  }
  return tariff.assemblyPriceUah + count * tariff.perPhotoPriceUah;
}
