import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';
import { contactConfig } from '../config';
import { ContactForm } from './contact/ContactForm';

gsap.registerPlugin(ScrollTrigger);

export function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapRequested, setMapRequested] = useState(false);

  // Start loading the Google map well before the contact section scrolls into view, and open
  // the connections its iframe needs, so the map is ready when the visitor reaches it.
  // (Native loading="lazy" waits until the iframe is nearly on screen.)
  useEffect(() => {
    const el = mapRef.current;
    if (!el || mapRequested) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        for (const origin of ['https://maps.gstatic.com', 'https://maps.googleapis.com', 'https://fonts.gstatic.com']) {
          const link = document.createElement('link');
          link.rel = 'preconnect';
          link.href = origin;
          link.crossOrigin = '';
          document.head.appendChild(link);
        }
        setMapRequested(true);
      },
      { rootMargin: '1500px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [mapRequested]);
  const hasContactContent = Boolean(contactConfig.titleRegular);

  useEffect(() => {
    if (!hasContactContent) return;

    const ctx = gsap.context(() => {
      // Heading animation
      ScrollTrigger.create({
        trigger: headingRef.current,
        start: 'top 85%',
        onEnter: () => {
          gsap.fromTo(
            headingRef.current,
            { y: 60, opacity: 0 },
            { y: 0, opacity: 1, duration: 1, ease: 'power3.out' }
          );
        },
        once: true,
      });

      // Content animation
      const contactItems = contentRef.current?.querySelectorAll('.contact-item');
      if (contactItems && contactItems.length > 0) {
        ScrollTrigger.create({
          trigger: contentRef.current,
          start: 'top 78%',
          onEnter: () => {
            gsap.fromTo(
              contactItems,
              { y: 40, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.8,
                ease: 'power3.out',
                stagger: 0.1,
              }
            );
          },
          once: true,
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [hasContactContent]);

  if (!hasContactContent) return null;

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="relative w-full py-24 md:py-32 bg-forest-dark scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Heading */}
        <div ref={headingRef} className="text-center mb-16 opacity-0">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-sans font-bold text-white tracking-tight leading-tight">
            {contactConfig.titleRegular}{' '}
            <span className="font-serif italic font-normal text-white/75">
              {contactConfig.titleItalic}
            </span>
          </h2>
          {contactConfig.description && (
            <p className="mt-6 text-white/70 font-body text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
              {contactConfig.description}
            </p>
          )}
        </div>

        {/* Content Grid */}
        <div ref={contentRef} className="grid lg:grid-cols-2 gap-12 lg:gap-16">
          {/* Left Column - Contact Info & Map */}
          <div className="space-y-8">
            {/* Contact Details */}
            <div className="flex flex-col gap-6">
              <div className="contact-item bg-forest-mid/45 p-6 rounded-lg shadow-sm border border-white/10 opacity-0">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-white/75" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-body text-white/55 uppercase tracking-wider mb-1">
                      {contactConfig.phoneLabel}
                    </p>
                    <a 
                      href={`tel:${contactConfig.phone.replace(/\D/g, '')}`}
                      className="text-lg font-sans font-semibold text-white/90 hover:text-white transition-colors"
                    >
                      {contactConfig.phone}
                    </a>
                  </div>
                </div>
              </div>

              <div className="contact-item bg-forest-mid/45 p-6 rounded-lg shadow-sm border border-white/10 opacity-0">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-white/75" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-body text-white/55 uppercase tracking-wider mb-1">
                      {contactConfig.emailLabel}
                    </p>
                    <a 
                      href={`mailto:${contactConfig.email}`}
                      className="text-lg font-sans font-semibold text-white/90 hover:text-white transition-colors"
                    >
                      {contactConfig.email}
                    </a>
                  </div>
                </div>
              </div>

              <div className="contact-item bg-forest-mid/45 p-6 rounded-lg shadow-sm border border-white/10 opacity-0">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-white/75" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-body text-white/55 uppercase tracking-wider mb-1">
                      {contactConfig.addressLabel}
                    </p>
                    <p className="text-base font-body text-white/85 whitespace-pre-line">
                      {contactConfig.address}
                    </p>
                  </div>
                </div>
              </div>

              <div className="contact-item bg-forest-mid/45 p-6 rounded-lg shadow-sm border border-white/10 opacity-0">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-white/75" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-body text-white/55 uppercase tracking-wider mb-1">
                      {contactConfig.hoursLabel}
                    </p>
                    <p className="text-base font-body text-white/85 whitespace-pre-line">
                      {contactConfig.hours}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Map */}
            <div className="contact-item bg-forest-mid/45 rounded-lg shadow-sm border border-white/10 overflow-hidden opacity-0">
              <div ref={mapRef} className="relative aspect-video w-full">
                {/* Shown until the map paints over it */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/70 text-sm font-body">
                  <MapPin className="w-6 h-6" strokeWidth={1.5} />
                  <span>724 Bonded Parkway, Streamwood, IL</span>
                </div>
                {mapRequested && (
                  <iframe
                    src={contactConfig.mapEmbedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                    title="MC PRO, Inc. office location — 724 Bonded Parkway, Streamwood, IL"
                    className="relative w-full h-full"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Contact Form */}
          <div className="contact-item bg-forest-mid/45 p-8 md:p-10 rounded-lg shadow-sm border border-white/10 opacity-0">
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
