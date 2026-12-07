import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Images, MapPin } from 'lucide-react';
import { responsiveImageProps } from '../lib/responsiveImage';
import type { CompletedProject } from '../pages';
import { PhotoLightbox } from './PhotoLightbox';

/** Card with the project's cover photo; opens a pop-up gallery of the remaining photos. */
function ProjectCard({ project }: { project: CompletedProject }) {
  const [index, setIndex] = useState(0);
  const { photos } = project;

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

      <PhotoLightbox title={project.title} subtitle={project.location} photos={photos} index={index} onIndexChange={setIndex} />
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
