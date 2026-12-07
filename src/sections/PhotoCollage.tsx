import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { responsiveImageProps } from '../lib/responsiveImage';
import type { PhotoCollage as PhotoCollageData } from '../pages';
import { PhotoLightbox } from './PhotoLightbox';

/** Grid cell per photo shape. "wide" is tall on mobile and two columns wide from md up;
 *  "panorama" is two columns wide everywhere. Order photos so both the 2-column (mobile)
 *  and 3-column grid fill without holes. */
const cellClass = {
  large: 'col-span-2 row-span-2',
  wide: 'row-span-2 md:row-span-1 md:col-span-2',
  tall: 'row-span-2',
  panorama: 'col-span-2',
  square: '',
} as const;

/** Wide cells crop landscape photos hard; favour the lower part, where the work usually is */
const imgPosition = { wide: 'object-[center_80%]' } as Partial<Record<keyof typeof cellClass, string>>;

/** Mosaic of photos; clicking one opens it in the full-screen viewer. */
export function PhotoCollage({ collage }: { collage: PhotoCollageData }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const { photos } = collage;

  return (
    <section aria-labelledby="photo-collage">
      <h2 id="photo-collage" className="font-sans font-bold tracking-tight text-2xl md:text-3xl mb-6">
        {collage.heading}
      </h2>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <ul className="grid grid-cols-2 md:grid-cols-3 auto-rows-[140px] sm:auto-rows-[180px] md:auto-rows-[200px] grid-flow-dense gap-3 md:gap-4">
          {photos.map((photo, i) => (
            <li key={photo.src} className={cellClass[photo.shape ?? 'square']}>
              <button
                type="button"
                onClick={() => {
                  setIndex(i);
                  setOpen(true);
                }}
                aria-label={`Open photo ${i + 1} of ${photos.length}: ${photo.alt}`}
                className="group relative block h-full w-full overflow-hidden rounded-2xl shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-forest-dark/40"
              >
                <img
                  {...responsiveImageProps(photo.src, '(min-width: 768px) 560px, 100vw')}
                  alt={photo.alt}
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover ${imgPosition[photo.shape ?? 'square'] ?? ''} transition-transform duration-500 group-hover:scale-105`}
                />
              </button>
            </li>
          ))}
        </ul>
        <PhotoLightbox title={collage.heading} photos={photos} index={index} onIndexChange={setIndex} />
      </DialogPrimitive.Root>
    </section>
  );
}
