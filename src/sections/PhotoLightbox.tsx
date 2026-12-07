import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { responsiveImageProps } from '../lib/responsiveImage';
import type { ProjectPhoto } from '../pages';

interface PhotoLightboxProps {
  title: string;
  /** Shown before "Photo n of m" */
  subtitle?: string;
  photos: ProjectPhoto[];
  index: number;
  onIndexChange: (index: number) => void;
}

/** Full-screen photo viewer. Render inside a Radix Dialog.Root. */
export function PhotoLightbox({ title, subtitle, photos, index, onIndexChange }: PhotoLightboxProps) {
  const photo = photos[index];
  const step = (delta: number) => onIndexChange((index + delta + photos.length) % photos.length);

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/95 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        className="fixed inset-0 z-50 flex flex-col p-4 md:p-8 text-white outline-none"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <DialogPrimitive.Title className="font-sans font-bold text-lg md:text-2xl">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Description className="font-body text-sm text-white/70">
              {subtitle && `${subtitle} · `}Photo {index + 1} of {photos.length}
            </DialogPrimitive.Description>
          </div>
          <DialogPrimitive.Close className="rounded-full p-2 hover:bg-white/15 transition-colors" aria-label="Close gallery">
            <X className="w-6 h-6" />
          </DialogPrimitive.Close>
        </div>

        <div className="relative flex-1 min-h-0 my-4 flex items-center justify-center">
          <img
            key={photo.src}
            {...responsiveImageProps(photo.src, '100vw')}
            alt={photo.alt}
            className="max-h-full max-w-full w-auto h-auto object-contain rounded-lg"
          />
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous photo"
                className="absolute left-0 md:left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 md:p-3 hover:bg-white hover:text-forest-dark transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next photo"
                className="absolute right-0 md:right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 md:p-3 hover:bg-white hover:text-forest-dark transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>

        <ul className="flex justify-center gap-2 overflow-x-auto">
          {photos.map((thumb, i) => (
            <li key={thumb.src} className="shrink-0">
              <button
                type="button"
                onClick={() => onIndexChange(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={`block h-14 w-20 md:h-16 md:w-24 overflow-hidden rounded-md border-2 transition-opacity ${
                  i === index ? 'border-white opacity-100' : 'border-transparent opacity-50 hover:opacity-100'
                }`}
              >
                <img {...responsiveImageProps(thumb.src, '96px')} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
