import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, Images, MapPin, X } from 'lucide-react';
import { responsiveImageProps } from '../lib/responsiveImage';
import type { CompletedProject } from '../pages';

/** Card with the project's cover photo; opens a pop-up gallery of the remaining photos. */
function ProjectCard({ project }: { project: CompletedProject }) {
  const [index, setIndex] = useState(0);
  const { photos } = project;
  const photo = photos[index];
  const step = (delta: number) => setIndex((i) => (i + delta + photos.length) % photos.length);

  return (
    <DialogPrimitive.Root onOpenChange={(open) => open && setIndex(0)}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label={`${project.title}, ${project.location}: view ${photos.length} photos`}
          className="group relative block w-full aspect-[4/3] overflow-hidden rounded-[1.5rem] shadow-lg text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-forest-dark/40"
        >
          <img
            {...responsiveImageProps(project.cover.src, '(min-width: 640px) 440px, 100vw')}
            alt={project.cover.alt}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 via-35% to-transparent" aria-hidden />
          <span className="absolute inset-x-0 bottom-0 p-4 text-white">
            <span className="block font-sans font-semibold text-sm md:text-base leading-snug">{project.title}</span>
            <span className="mt-1 flex items-center gap-1 font-body text-xs text-white/80">
              <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
              {project.location}
            </span>
            <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur px-3 py-1 text-xs font-semibold group-hover:bg-white group-hover:text-forest-dark transition-colors">
              <Images className="w-3.5 h-3.5" strokeWidth={1.75} />
              View {photos.length} photos
            </span>
          </span>
        </button>
      </DialogPrimitive.Trigger>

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
              <DialogPrimitive.Title className="font-sans font-bold text-lg md:text-2xl">{project.title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="font-body text-sm text-white/70">
                {project.location} · Photo {index + 1} of {photos.length}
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
                  onClick={() => setIndex(i)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-current={i === index}
                  className={`block h-14 w-20 md:h-16 md:w-24 overflow-hidden rounded-md border-2 transition-opacity ${
                    i === index ? 'border-white opacity-100' : 'border-transparent opacity-50 hover:opacity-100'
                  }`}
                >
                  <img
                    {...responsiveImageProps(thumb.src, '96px')}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ProjectGallery({ projects }: { projects: CompletedProject[] }) {
  return (
    <section aria-labelledby="completed-projects">
      <h2 id="completed-projects" className="font-sans font-bold tracking-tight text-2xl md:text-3xl mb-6">
        Completed projects
      </h2>
      <ul className="grid gap-6 sm:grid-cols-2">
        {projects.map((project) => (
          <li key={project.title}>
            <ProjectCard project={project} />
          </li>
        ))}
      </ul>
    </section>
  );
}
