// Service & location landing pages. One entry = one prerendered URL (https://mcprogc.com/<slug>).
// This list drives the page component, the prerendered <head> (title, description, canonical,
// JSON-LD), internal links and the sitemap test. Keep facts in sync with config.ts and llms.txt.
// NDA: never name clients, brands or suppliers here.

const assetPath = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

export interface PageSection {
  heading: string;
  body?: string[];
  bullets?: string[];
  /** Compact multi-column list of place names */
  cities?: string[];
}

export interface PageFaq {
  question: string;
  answer: string;
}

export interface ProjectPhoto {
  src: string;
  alt: string;
  /** Cell size in a photo collage (default square) */
  shape?: 'square' | 'wide' | 'tall' | 'large' | 'panorama';
}

/** Mosaic of job-site photos; clicking one opens a full-screen viewer */
export interface PhotoCollage {
  heading: string;
  /** Heading of the section to show the collage after; right under the hero when unset or not found */
  afterSection?: string;
  photos: ProjectPhoto[];
}

/** A finished job shown as a card; clicking it opens a photo gallery */
export interface CompletedProject {
  /** Generic description only — NDA: never the client's brand name */
  title: string;
  location: string;
  cover: ProjectPhoto;
  /** Shown in the gallery pop-up */
  photos: ProjectPhoto[];
}

export interface ServicePage {
  slug: string;
  /** Short label for links (footer, related pages, breadcrumbs) */
  navLabel: string;
  /** <title> — keep at or under 60 characters */
  metaTitle: string;
  /** Meta description — keep at or under 155 characters */
  metaDescription: string;
  h1: string;
  intro: string[];
  image?: string;
  imageAlt?: string;
  /** Google My Maps embed URL (https://www.google.com/maps/d/embed?mid=...); shown in the hero instead of image */
  mapEmbedUrl?: string;
  /** iframe title for the hero map, required when mapEmbedUrl is set */
  mapTitle?: string;
  /** schema.org Service.serviceType; omit for non-service pages (service area) */
  serviceType?: string;
  sections: PageSection[];
  /** Hide the "By the numbers" stats block */
  hideStats?: boolean;
  /** Completed projects gallery, shown right under the hero */
  projects?: CompletedProject[];
  /** Photo collage; placement set by its afterSection */
  collage?: PhotoCollage;
  faqs: PageFaq[];
  /** Slugs of related pages linked at the bottom */
  related: string[];
}

export const servicePages: ServicePage[] = [
  {
    slug: 'general-contractor-chicago',
    navLabel: 'General Contractor Chicago',
    metaTitle: 'General Contractor in Chicago & NW Suburbs | MC PRO',
    metaDescription:
      'Licensed and insured general contractor for Chicago and the northwest suburbs. Commercial remodeling, self-performed trades, night work. Founded in 2018.',
    h1: 'General Contractor in Chicago and the Northwest Suburbs',
    intro: [
      'MC PRO, Inc. is a general contractor based in Streamwood, Illinois, serving Chicago and the Chicago metropolitan area. Founded in 2018, the company is backed by a team with 20 years of construction experience (since 2006, earlier under other company names) and focus on commercial remodeling for businesses that need to stay open.',
      'As your general contractor we manage the full scope of work: scheduling, trade coordination, inspections and handover. Unlike many general contractors, we also self-perform the core trades with our own crews, so fewer subcontractors stand between you and the result.',
    ],
    image: assetPath('/service-site-coordination.jpg'),
    imageAlt: 'MC PRO project lead coordinating trades on a commercial job site',
    serviceType: 'General contracting',
    sections: [
      {
        heading: 'What a general contractor does for you',
        body: [
          'A general contractor is the one company responsible for your project from first drawing to final punch list. At MC PRO that covers pre-construction, procurement, the work itself and the paperwork in between.',
        ],
        bullets: [
          'Drawing verification, shop drawings and schedule planning',
          'Material ordering and procurement',
          'Self-performed trades plus coordinated plumbing, HVAC and fire-sprinkler partners',
          'Inspections coordinated as the work progresses',
          'Daily photo progress updates',
          'Final punch list and handover',
        ],
      },
      {
        heading: 'Commercial projects we take on',
        bullets: [
          'Quick-service restaurants: over 200 remodels for a national brand, across 14 brand decor packages',
          'Retail stores and pharmacies',
          'Banks and service locations',
          'Hotels and hospitality spaces',
          'Industrial facilities',
          'Full scope of work or individual trade packages',
        ],
      },
      {
        heading: 'Trades we self-perform',
        body: [
          'Our own crews handle demolition, rough and finish carpentry, acoustical ceilings (ACT), tile, floor grinding and prep, concrete cutting, coring and pours, electrical, masonry restoration, painting and wallcovering. Our MEP team is licensed in Illinois and Wisconsin.',
        ],
      },
      {
        heading: 'Work that keeps your business open',
        body: [
          'Most of our clients cannot close for construction. We schedule demolition and noisy work overnight or after hours, phase the work in occupied spaces and leave each area clean before opening. Front-of-house restaurant remodels have been completed in three overnight shifts while the restaurant stayed open every day.',
        ],
      },
      {
        heading: 'Where we work in the Chicago area',
        body: [
          'Our office and yard are at 724 Bonded Parkway in Streamwood, in the northwest suburbs. From there our own trucks, trailers and tools reach job sites across Chicago, Cook and DuPage counties and the surrounding suburbs, including Schaumburg, Hoffman Estates, Elgin, Bartlett, Hanover Park, Arlington Heights, Palatine and Naperville. We also work across Illinois and Wisconsin.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Are you a licensed and insured general contractor?',
        answer:
          'Yes. MC PRO, Inc. is licensed and insured in Illinois, and our MEP team is licensed in Illinois and Wisconsin.',
      },
      {
        question: 'Do you work in the city of Chicago or only the suburbs?',
        answer:
          'Both. We are based in Streamwood and work in Chicago and across the Chicago metropolitan area, including Cook and DuPage counties.',
      },
      {
        question: 'Can you take only part of the project?',
        answer:
          'Yes. We manage the full scope of work as general contractor, or deliver individual trade packages such as demolition, carpentry, ACT ceilings, tile, floor prep or electrical.',
      },
      {
        question: 'How do we get a quote?',
        answer:
          'Call (773) 550-0250, email office@mcprogc.com or send your bid package. We review drawings and scope and reply with a proposal and schedule.',
      },
    ],
    related: ['commercial-remodeling', 'restaurant-remodeling', 'night-work', 'service-area'],
  },
  {
    slug: 'commercial-remodeling',
    navLabel: 'Commercial Remodeling',
    metaTitle: 'Commercial Remodeling & General Contractor, Chicago | MC PRO',
    metaDescription:
      'Commercial general contractor for remodeling and construction in the Chicago area: restaurants, retail, banks, hotels, industrial. Night work available.',
    h1: 'Commercial Remodeling and Construction Contractor for the Chicago Area',
    intro: [
      'MC PRO, Inc. is a commercial general contractor based in Streamwood, Illinois, founded in 2018. For 20 years our team has remodeled and built out spaces for businesses that cannot afford to close: quick-service restaurants, retail stores and pharmacies, banks, hotels and industrial facilities.',
      'We take on the full scope of work as general contractor or deliver individual trade packages, and we self-perform the core trades with our own crews. That means fewer handoffs, consistent quality and a schedule we control.',
    ],
    image: assetPath('/service-commercial-buildout.jpg'),
    imageAlt: 'Commercial storefront interior during build-out with ceiling grid, framing and new counters',
    serviceType: 'Commercial remodeling',
    collage: {
      heading: 'From our commercial job sites',
      afterSection: 'Trades we self-perform',
      photos: [
        {
          src: assetPath('/commercial-remodeling-roof-deck.jpg'),
          alt: 'Crew rolling out roofing underlayment on the new plywood roof deck of a commercial addition',
          shape: 'large',
        },
        {
          src: assetPath('/commercial-remodeling-roof-tie-in.jpg'),
          alt: 'New roof framing tied into the existing building, with the old trusses opened up',
          shape: 'tall',
        },
        {
          src: assetPath('/commercial-remodeling-second-floor-framing.jpg'),
          alt: 'Second-floor addition framing: new joists and stud walls above a commercial building',
          shape: 'wide',
        },
        {
          src: assetPath('/commercial-remodeling-block-walls.jpg'),
          alt: 'New concrete block walls going up next to scaffolding at dusk',
          shape: 'tall',
        },
        {
          src: assetPath('/commercial-remodeling-shell-panorama.jpg'),
          alt: 'Panorama of a commercial shell with new steel columns, block walls and an open storefront',
          shape: 'panorama',
        },
        {
          src: assetPath('/commercial-remodeling-storefront-opening.jpg'),
          alt: 'New storefront opening with steel columns under an insulated wood roof structure',
          shape: 'wide',
        },
        {
          src: assetPath('/commercial-remodeling-floor-joists.jpg'),
          alt: 'Roof joists framed over a commercial space, next to the existing flat roof and rooftop units',
        },
      ],
    },
    sections: [
      {
        heading: 'Commercial spaces we remodel',
        bullets: [
          'Quick-service restaurants: over 200 remodels for a national brand, across 14 brand decor packages',
          'Retail stores and pharmacies',
          'Banks and service locations',
          'Hotels and hospitality spaces',
          'Industrial facilities',
        ],
      },
      {
        heading: 'Commercial general contractor or trade partner',
        body: [
          'Owners, franchisees and property managers hire us as their commercial general contractor: we take the drawings, plan the schedule, order materials, run the site and hand over a finished space.',
          'General contractors and brand programs also hire us for individual trade packages, such as demolition, carpentry, acoustical ceilings or electrical, when they need a reliable crew that can work at night.',
        ],
      },
      {
        heading: 'Trades we self-perform',
        body: [
          'Our own crews handle the work that drives quality and schedule. Plumbing, HVAC and fire-sprinkler work is done by long-term partners we coordinate on site, and our MEP team is licensed in Illinois and Wisconsin.',
        ],
        bullets: [
          'Demolition',
          'Rough and finish carpentry',
          'Acoustical ceilings (ACT)',
          'Tile, floor grinding and prep',
          'Concrete cutting, coring and pours',
          'Electrical',
          'Masonry restoration',
          'Painting and wallcovering',
        ],
      },
      {
        heading: 'Remodeling while you stay open',
        body: [
          'Most of our clients keep serving customers during construction. We schedule demolition and noisy work overnight or after hours, phase the work in occupied spaces, coordinate inspections between shifts and send photo progress updates after every shift.',
          'Front-of-house restaurant remodels have been completed in three overnight shifts while the restaurant stayed open every day.',
        ],
      },
      {
        heading: 'How a commercial construction project runs',
        bullets: [
          'Bid: we review your drawings, scope or bid package and reply with a proposal and schedule',
          'Pre-construction: drawing verification, shop drawings, material ordering and schedule planning',
          'Mobilization with our own trucks, trailers, tools and dumpster',
          'Self-performed trades plus coordinated MEP partners',
          'Daily photo updates and inspections coordinated as we go',
          'Final punch list and handover',
        ],
      },
      {
        heading: 'Multi-location and brand programs',
        body: [
          'Working through 14 decor packages for one national restaurant brand taught us to follow brand standards exactly, verify drawings before work starts and order materials early. We bring the same process to multi-location retail and restaurant programs across Illinois and Wisconsin.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do you take full projects or individual trades?',
        answer:
          'Both. We manage the full scope of work as commercial general contractor, or we deliver individual trade packages such as demolition, carpentry, ACT ceilings, tile or electrical.',
      },
      {
        question: 'Can our business stay open during the remodel?',
        answer:
          'Yes. We plan night and after-hours shifts and phase the work in occupied spaces so restaurants, stores and hotels keep operating.',
      },
      {
        question: 'How long does a commercial remodel take?',
        answer:
          'It depends on the scope and the hours we can work. Front-of-house restaurant remodels have been completed in three overnight shifts; larger remodels are phased so the business stays open. We set the schedule with you before work starts.',
      },
      {
        question: 'Can we send you a bid package?',
        answer:
          'Yes. Email your drawings or bid package to office@mcprogc.com or call (773) 550-0250. We review the scope and reply with a proposal and schedule.',
      },
      {
        question: 'Are you licensed and insured?',
        answer:
          'Yes. MC PRO, Inc. is licensed and insured in Illinois, and our MEP team is licensed in Illinois and Wisconsin.',
      },
      {
        question: 'Where do you work?',
        answer:
          'We are based in Streamwood, Illinois and work across the Chicago metropolitan area, Illinois and Wisconsin.',
      },
    ],
    related: ['restaurant-remodeling', 'retail-remodeling', 'hospitality-remodeling', 'night-work'],
  },
  {
    slug: 'restaurant-remodeling',
    navLabel: 'Restaurant Remodeling',
    metaTitle: 'Restaurant Remodeling Contractor in Chicago | MC PRO',
    metaDescription:
      'Restaurant remodels and build-outs in Chicago, done overnight so you stay open. 200+ remodels across 14 brand decor packages. Call (773) 550-0250.',
    h1: 'Restaurant Remodeling and Build-Out Contractor in Chicago',
    intro: [
      'Restaurant remodeling is the core of our business. MC PRO, Inc. is a commercial general contractor in Streamwood, Illinois, and has completed more than 200 remodels for a national quick-service restaurant brand, across 14 brand decor packages, in Chicago, the suburbs, Illinois and Wisconsin.',
      'We build around your operating hours. Front-of-house remodels have been completed in three overnight shifts while the restaurant stayed open every day.',
    ],
    image: assetPath('/service-commercial-restaurant.jpg'),
    imageAlt: 'Restaurant dining room remodel in progress with new booths, wood paneling and pendant lighting',
    serviceType: 'Restaurant remodeling',
    sections: [
      {
        heading: 'What we remodel',
        bullets: [
          'Dining rooms and front of house',
          'Brand decor package rollouts and re-imaging',
          'Ceilings, lighting and electrical',
          'Floors: tile, grinding and prep',
          'Restrooms, finishes, painting and wallcovering',
        ],
      },
      {
        heading: 'Dining room renovations',
        body: [
          'The dining room is what your guests see, so it is where most remodels start. We remove and replace booths and seating areas, wall finishes, ceilings and lighting, floors and tile, and finish carpentry. Work is split into overnight shifts, so the dining room is clean and open for service every morning.',
        ],
      },
      {
        heading: 'Restaurant build-outs',
        body: [
          'For an interior build-out we act as the general contractor: we verify the drawings, plan the schedule, order materials early and coordinate plumbing, HVAC and fire-sprinkler partners. Our own crews self-perform demolition, framing and carpentry, ACT ceilings, tile and floor prep, electrical, painting and finishes, so one company is accountable for the result.',
        ],
      },
      {
        heading: 'Built around your service hours',
        body: [
          'Demolition and noisy work happen overnight. Each morning the space is clean and ready for service, and you get photo updates after every shift. Inspections are coordinated between shifts so the schedule does not slip.',
        ],
      },
      {
        heading: 'Experience with brand standards',
        body: [
          'Working through 14 decor packages for one national brand taught us to follow brand standards exactly, verify drawings before work starts and order materials early so nothing holds up an overnight schedule.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How long does a restaurant remodel take?',
        answer:
          'It depends on scope. Front-of-house remodels have been completed in three overnight shifts while the restaurant stayed open every day.',
      },
      {
        question: 'Can you renovate the dining room without closing the restaurant?',
        answer:
          'Yes. We work in overnight shifts and leave the dining room clean and ready for service every morning.',
      },
      {
        question: 'Do you work with franchise owners and brand programs?',
        answer:
          'Yes. We have delivered more than 200 remodels for a national quick-service brand across 14 decor packages, and references are available on request.',
      },
      {
        question: 'Do you handle multiple locations?',
        answer:
          'Yes. We take on multi-location restaurant work across Chicago, the suburbs, Illinois and Wisconsin.',
      },
    ],
    related: ['night-work', 'retail-remodeling', 'commercial-remodeling', 'service-area'],
  },
  {
    slug: 'retail-remodeling',
    navLabel: 'Retail Remodeling & Build-Outs',
    metaTitle: 'Retail Store Remodeling & Build-Out Contractor | MC PRO',
    metaDescription:
      'Retail store remodels and build-outs in the Chicago area, phased so you stay open. Multi-location programs, self-performed trades. Call (773) 550-0250.',
    h1: 'Retail Store Remodeling and Build-Out Contractor',
    intro: [
      'MC PRO, Inc. is a commercial general contractor that remodels and builds out retail stores, pharmacies and other service locations across the Chicago area, Illinois and Wisconsin. We phase the work so your doors stay open and your customers can still shop.',
      'Our own crews self-perform demolition, carpentry, ceilings, flooring, electrical and finishes, so one contractor is accountable for quality and schedule.',
    ],
    image: assetPath('/project-office-1.jpg'),
    imageAlt: 'Commercial interior with acoustical ceiling grid and linear lighting',
    serviceType: 'Retail remodeling',
    sections: [
      {
        heading: 'Typical retail scopes',
        bullets: [
          'Store refreshes and full interior remodels',
          'Interior build-outs of retail spaces',
          'Pharmacy and service-counter build-outs',
          'Bank branch and service location updates',
          'Acoustical ceilings (ACT) and lighting',
          'Flooring and tile',
          'Painting, wallcovering and finish carpentry',
        ],
      },
      {
        heading: 'Retail build-outs',
        body: [
          'For a build-out we take the space from demolition to opening day as the general contractor: drawing verification, schedule, material ordering, our own crews for the core trades and coordinated plumbing, HVAC and fire-sprinkler partners. Inspections are scheduled as the work progresses, so opening dates hold.',
        ],
      },
      {
        heading: 'Multi-location retail renovations',
        body: [
          'When the same scope rolls out to several stores, consistency matters as much as speed. We work from one set of brand standards, verify drawings for every location, order materials early and use the same crews and the same checklist from store to store. The process comes from more than 200 multi-location remodels for a national restaurant brand.',
        ],
      },
      {
        heading: 'Phased work in occupied spaces',
        body: [
          'We split the store into work zones, schedule loud and dusty work after hours, and leave each area clean before opening. Inspections are coordinated between shifts and you receive daily photo updates.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can you work while the store is open?',
        answer:
          'Yes. We phase the work and move noisy tasks to night and after-hours shifts so the store keeps operating.',
      },
      {
        question: 'Do you take on remodels for several stores at once?',
        answer:
          'Yes. We run multi-location programs across the Chicago area, Illinois and Wisconsin with the same crews and checklist at every store.',
      },
      {
        question: 'How are inspections handled?',
        answer:
          'We coordinate inspections between shifts as part of the schedule so work keeps moving.',
      },
    ],
    related: ['commercial-remodeling', 'night-work', 'restaurant-remodeling', 'service-area'],
  },
  {
    slug: 'hospitality-remodeling',
    navLabel: 'Hotel & Hospitality Renovation',
    metaTitle: 'Hotel Renovation Contractor: Lobbies & Guest Rooms | MC PRO',
    metaDescription:
      'Hotel lobby, guest room and common area renovations in Illinois and Wisconsin, phased around your guests with night and after-hours work.',
    h1: 'Hotel Renovation Contractor for Lobbies, Guest Rooms and Common Areas',
    intro: [
      'MC PRO, Inc. is a commercial general contractor that renovates hotels and hospitality spaces in Illinois and Wisconsin: lobbies, guest rooms, corridors, restaurants and bars. We plan the work around your guests: phased areas, night and after-hours shifts and clean, safe spaces every morning.',
      'We self-perform the trades that matter most in guest-facing spaces, from demolition and carpentry to ceilings, tile, finishes and electrical.',
    ],
    image: assetPath('/project-restaurant-1.jpg'),
    imageAlt: 'Restaurant dining room with bar, lounge seating and custom lighting',
    serviceType: 'Hotel and hospitality renovation',
    hideStats: true,
    sections: [
      {
        heading: 'Hospitality spaces we renovate',
        bullets: [
          'Lobbies, front desks and common areas',
          'Guest rooms',
          'Restaurants, bars and lounges',
          'Corridors and back-of-house areas',
          'Ceilings, lighting and electrical',
          'Tile and flooring',
          'Painting, wallcovering and finish carpentry',
        ],
      },
      {
        heading: 'Hotel lobby renovations',
        body: [
          'The lobby never really closes, so we renovate it in phases. Noisy work such as demolition and cutting happens at night, active work zones are closed off, and the guest path to the front desk and elevators stays open and clean. Ceilings, lighting, flooring, wall finishes and finish carpentry are handled by our own crews.',
        ],
      },
      {
        heading: 'Guest room renovations',
        body: [
          'We renovate guest rooms floor by floor or in blocks of rooms, so the hotel keeps selling the rest of its inventory. Our crews self-perform demolition, flooring and tile, painting and wallcovering, ceilings, electrical and finish carpentry, and every block is cleaned and ready before it goes back into service.',
        ],
      },
      {
        heading: 'Guests first',
        body: [
          'We phase the work so guests are not disturbed, keep work areas closed off and clean, and schedule noisy tasks for when they cause the least impact. You get photo updates after every shift.',
        ],
      },
    ],
    projects: [
      {
        title: 'Full-service hotel atrium and lobby renovation',
        location: 'Itasca, IL',
        cover: {
          src: assetPath('/project-hotel-itasca-atrium-works.jpg'),
          alt: 'Hotel atrium during renovation, with the lobby floor taped off around the elevator tower',
        },
        photos: [
          {
            src: assetPath('/project-hotel-itasca-elevator-tower.jpg'),
            alt: 'Technician on a rope working on the atrium elevator tower under the glass roof',
          },
          {
            src: assetPath('/project-hotel-itasca-lobby-lounge.jpg'),
            alt: 'Renovated lobby lounge with linear fireplaces, gold seating and a timber pergola',
          },
          {
            src: assetPath('/project-hotel-itasca-bar.jpg'),
            alt: 'Renovated hotel bar with wood back bar, brass pendant lights and new bar stools',
          },
          {
            src: assetPath('/project-hotel-itasca-lobby.jpg'),
            alt: 'Finished atrium lobby with stone floor, lounge seating, green wall and front desk',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'Can the hotel stay open during renovation?',
        answer:
          'Yes. We phase the work and use night and after-hours shifts so the property keeps operating.',
      },
      {
        question: 'Do you renovate guest rooms?',
        answer:
          'Yes. We renovate guest rooms floor by floor or in blocks of rooms, so the rest of the hotel stays available to guests.',
      },
      {
        question: 'How do you renovate a lobby while guests are checking in?',
        answer:
          'We work in phases, move noisy work to night shifts and keep a clean, safe path to the front desk and elevators at all times.',
      },
      {
        question: 'Do you work outside Illinois?',
        answer:
          'Yes. We also work in Wisconsin, and our MEP team is licensed in both Illinois and Wisconsin.',
      },
    ],
    related: ['night-work', 'restaurant-remodeling', 'commercial-remodeling', 'service-area'],
  },
  {
    slug: 'night-work',
    navLabel: 'Night & Phased Work',
    metaTitle: 'Phased & After-Hours Commercial Renovations | MC PRO',
    metaDescription:
      'Phased and overnight commercial renovations in occupied spaces, so your business stays open. Inspections between shifts, daily photo updates.',
    h1: 'Phased and After-Hours Commercial Renovations in Occupied Spaces',
    intro: [
      'Closing for a remodel costs revenue and customers. MC PRO, Inc. is a commercial general contractor that renovates occupied spaces: we phase the work and schedule demolition and noisy work overnight and after hours, so restaurants, stores, banks and hotels stay open while we build.',
      'Front-of-house restaurant remodels have been completed in three overnight shifts while the restaurant stayed open every day.',
    ],
    image: assetPath('/featured-office-complex.jpg'),
    imageAlt: 'Commercial building entrance lit up at dusk',
    serviceType: 'Night and after-hours construction',
    hideStats: true,
    collage: {
      heading: 'Our crews on night shifts',
      afterSection: 'How phased renovations work',
      photos: [
        {
          src: assetPath('/night-work-framing-overview.jpg'),
          alt: 'Night shift on a commercial build-out: new wood floor framing over a steel beam, lit by work lights',
          shape: 'large',
        },
        {
          src: assetPath('/night-work-floor-framing.jpg'),
          alt: 'Underside of new floor joists and decking, framed by our crew after dark',
          shape: 'tall',
        },
        {
          src: assetPath('/night-work-trash-enclosure.jpg'),
          alt: 'New masonry trash enclosure built at dusk behind a commercial property',
        },
        {
          src: assetPath('/night-work-store-interior.jpg'),
          alt: 'Store interior during an overnight remodel, with ceiling grid open and floor protection down',
        },
        {
          src: assetPath('/night-work-joists-steel-beam.jpg'),
          alt: 'Joists, blocking and steel beam of a second-floor addition, with scaffolding below',
          shape: 'tall',
        },
        {
          src: assetPath('/night-work-trash-enclosure-gate.jpg'),
          alt: 'Finished block trash enclosure with steel gate frames at dusk',
          shape: 'wide',
        },
      ],
    },
    sections: [
      {
        heading: 'How phased renovations work',
        body: [
          'We split the space into work zones and plan the order with you before work starts. Each phase is closed off from customers and staff, finished, cleaned and handed back before the next one opens. You always know which area is affected and when.',
        ],
        bullets: [
          'A phasing plan agreed before work starts',
          'Work zones closed off from customers and staff',
          'Each phase cleaned and handed back before the next begins',
          'Inspections coordinated between phases',
        ],
      },
      {
        heading: 'How night work runs',
        bullets: [
          'Overnight shifts for demolition and noisy work',
          'Inspections coordinated between shifts',
          'Daily photo progress updates after every shift',
          'Space cleaned and ready before opening',
        ],
      },
      {
        heading: 'Why it works with our own crews',
        body: [
          'Night schedules leave no room for no-shows. Because we self-perform demolition, carpentry, ceilings, tile, electrical and finishes with our own crews, and bring our own trucks, trailers, tools and dumpster, we control who is on site and when.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Which businesses use phased and after-hours work?',
        answer:
          'Mostly businesses that cannot close: quick-service restaurants, retail stores and pharmacies, banks and service locations, and hotels.',
      },
      {
        question: 'What is a phased renovation?',
        answer:
          'The space is renovated one zone at a time. The rest of the business keeps operating, and each zone is cleaned and handed back before the next one starts.',
      },
      {
        question: 'How do I know what happened overnight?',
        answer:
          'You receive photo progress updates after every shift, and inspections are coordinated between shifts.',
      },
    ],
    related: ['restaurant-remodeling', 'retail-remodeling', 'hospitality-remodeling', 'commercial-remodeling'],
  },
  {
    slug: 'service-area',
    navLabel: 'Service Area',
    metaTitle: 'Service Area: Chicago Area, Illinois & Wisconsin | MC PRO',
    metaDescription:
      'MC PRO, Inc. is based in Streamwood, IL and serves the Chicago metropolitan area, Illinois and Wisconsin.',
    h1: 'Commercial Contractor Serving the Chicago Area, Illinois and Wisconsin',
    intro: [
      'MC PRO, Inc. is based at 724 Bonded Parkway in Streamwood, Illinois, in the northwest suburbs of Chicago. From here we serve the Chicago metropolitan area, Illinois and Wisconsin.',
      'Our own trucks, vans, trailers and tools let us mobilize quickly, bring the dumpster and materials to site and start on schedule.',
    ],
    mapEmbedUrl: 'https://www.google.com/maps/d/embed?mid=1PR2JA-EC8XMg0hRXi9J28pel8Mp9TAk&ll=42.30%2C-87.53&z=8',
    mapTitle: 'MC PRO, Inc. service area map: Chicago area, northern Illinois, southeastern Wisconsin and northwest Indiana',
    sections: [
      {
        heading: 'Where we work',
        body: [
          'We work in these cities and the communities around them. We also take on larger and multi-location projects across Illinois and Wisconsin.',
        ],
        cities: [
          'Arlington Heights', 'Aurora', 'Bloomingdale', 'Bolingbrook', 'Buffalo Grove', 'Chicago',
          'Crown Point, IN', 'Crystal Lake', 'DeKalb', 'Des Plaines', 'Downers Grove', 'Elgin',
          'Elk Grove Village', 'Elkhart, IN', 'Elmhurst', 'Evanston', 'Gurnee', 'Hoffman Estates',
          'Huntley', 'Itasca', 'Joliet', 'Kenosha, WI', 'Lake Forest', 'Libertyville', 'Lombard',
          'Michigan City, IN', 'Milwaukee, WI', 'Naperville', 'Northbrook', 'Oak Brook',
          'Orland Park', 'Oswego', 'Palatine', 'Pleasant Prairie, WI', 'Plymouth, IN', 'Racine, WI',
          'Rockford', 'Rosemont', 'Schaumburg', 'Skokie', 'St. Charles', 'Streamwood',
          'Vernon Hills', 'Waukegan', 'Wheaton',
        ],
      },
      {
        heading: 'Counties and regions',
        body: [
          'In Illinois we work across Cook, DuPage, Kane, Lake, McHenry and Will counties, and further out in Kendall, DeKalb and Winnebago counties. We also take projects in southeastern Wisconsin and northwest Indiana.',
        ],
      },
      {
        heading: 'How we run jobs away from our yard',
        bullets: [
          'Our own trucks, trailers and tools, so crews arrive with what the job needs',
          'Self-performed core trades, so fewer outside subcontractors to schedule on site',
          'Night and after-hours shifts, so your location stays open',
          'Inspections coordinated between shifts and photo progress updates after every shift',
        ],
      },
      {
        heading: 'Office and hours',
        body: [
          '724 Bonded Parkway, Streamwood, IL 60107. Monday to Friday 8:00 AM to 4:00 PM, Saturday by appointment. Call (773) 550-0250 or email office@mcprogc.com.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do you work outside the Chicago area?',
        answer:
          'Yes. We work across Illinois and Wisconsin, especially on multi-location restaurant and retail programs.',
      },
      {
        question: 'Do you only work in the cities listed on this page?',
        answer:
          'No. The list shows where we work most often. We also take projects in the communities around them; call (773) 550-0250 if your location is not listed.',
      },
      {
        question: 'Can you work nights outside the Chicago area?',
        answer:
          'Yes. Night and after-hours shifts are available across our service area, so restaurants, stores and hotels can stay open during the remodel.',
      },
      {
        question: 'How do we get a quote for a project outside the Chicago area?',
        answer:
          'Email your drawings or bid package to office@mcprogc.com or call (773) 550-0250. We review the scope and reply with a proposal and schedule.',
      },
    ],
    related: ['general-contractor-chicago', 'commercial-remodeling', 'restaurant-remodeling', 'retail-remodeling'],
  },
];

export function findPage(pathname: string): ServicePage | undefined {
  const slug = pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
  return servicePages.find((page) => page.slug === slug);
}

export function pageBySlug(slug: string): ServicePage {
  const page = servicePages.find((p) => p.slug === slug);
  if (!page) throw new Error(`Unknown page slug: ${slug}`);
  return page;
}
