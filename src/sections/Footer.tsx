import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { ComponentType } from 'react';
import { Facebook, Instagram, Twitter, Linkedin, Mail } from 'lucide-react';
import { contactConfig, footerConfig } from '../config';

gsap.registerPlugin(ScrollTrigger);

type SocialIcon = ComponentType<{ className?: string; strokeWidth?: number }>;

/** lucide-react has no Pinterest icon; filled glyph from Simple Icons (CC0). */
function Pinterest({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
    </svg>
  );
}

const iconMap: Record<string, SocialIcon> = {
  Facebook,
  Instagram,
  Pinterest,
  Twitter,
  Linkedin,
  Mail,
};

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const footerLogoSrc = `${import.meta.env.BASE_URL}mc-pro-logo-footer.webp`;
  const hasFooterContent = Boolean(footerConfig.email) || footerConfig.navLinks.length > 0;

  useEffect(() => {
    if (!hasFooterContent) return;

    const ctx = gsap.context(() => {
      // Content — fade up
      ScrollTrigger.create({
        trigger: contentRef.current,
        start: 'top 88%',
        onEnter: () => {
          gsap.fromTo(
            contentRef.current,
            { y: 40, opacity: 0 },
            { y: 0, opacity: 1, duration: 1, ease: 'power3.out', delay: 0.3 }
          );
        },
        once: true,
      });
    }, footerRef);

    return () => ctx.revert();
  }, [hasFooterContent]);

  if (!hasFooterContent) return null;

  return (
    <footer
      ref={footerRef}
      id="footer"
      className="relative w-full bg-white pt-24 md:pt-32 pb-8 overflow-hidden scroll-mt-24"
      style={{ color: 'rgb(26 26 26)' }}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Footer Content */}
        <div ref={contentRef} className="opacity-0 text-center md:text-left">
          <div className="mb-6 md:mb-8 grid md:grid-cols-3">
            <img
              src={footerLogoSrc}
              alt="MC PRO, Inc. logo"
              width={428}
              height={120}
              className="h-20 md:h-24 w-auto object-contain mx-auto md:mx-0 md:col-start-2"
              loading="lazy"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-12 md:gap-8 mb-16">
            {/* Contact Info */}
            <div className="flex flex-col items-center md:items-start">
              {footerConfig.contactLabel && (
                <p className="text-[rgb(26_26_26)] text-sm font-body uppercase tracking-widest mb-4">
                  {footerConfig.contactLabel}
                </p>
              )}
              {contactConfig.phone && (
                <a
                  href={`tel:${contactConfig.phone.replace(/\D/g, '')}`}
                  className="mb-1 text-base md:text-lg font-sans font-semibold text-[rgb(26_26_26)] hover:text-[rgb(26_26_26)] transition-colors duration-300"
                >
                  {contactConfig.phone}
                </a>
              )}
              {footerConfig.email && (
                <a
                  href={`mailto:${footerConfig.email}`}
                  className="text-base md:text-lg font-sans font-semibold text-[rgb(26_26_26)] hover:text-[rgb(26_26_26)] transition-colors duration-300"
                >
                  {footerConfig.email}
                </a>
              )}
              {footerConfig.locationText && (
                <p className="mt-4 text-[rgb(26_26_26)] font-body text-sm whitespace-pre-line">
                  {footerConfig.locationText}
                </p>
              )}
              {footerConfig.socialLabel && (
                <p className="mt-6 text-[rgb(26_26_26)] text-sm font-body uppercase tracking-widest mb-4">
                  {footerConfig.socialLabel}
                </p>
              )}
              {footerConfig.socialLinks.length > 0 && (
                <div className="flex items-center justify-center md:justify-start gap-4">
                  {footerConfig.socialLinks.map((social) => {
                    const Icon = iconMap[social.iconName] || Mail;
                    return (
                      <a
                        key={social.label}
                        href={social.href}
                        aria-label={social.label}
                        className="w-10 h-10 rounded-full bg-offwhite flex items-center justify-center text-[rgb(26_26_26)] hover:bg-forest-dark hover:text-white transition-all duration-300"
                      >
                        <Icon className="w-5 h-5" strokeWidth={1.5} />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Navigation */}
            {footerConfig.navLinks.length > 0 && (
              <div className="flex flex-col items-center md:items-start">
                {footerConfig.navigationLabel && (
                  <p className="text-[rgb(26_26_26)] text-sm font-body uppercase tracking-widest mb-4">
                    {footerConfig.navigationLabel}
                  </p>
                )}
                <nav className="space-y-3 flex flex-col items-center md:items-start">
                  {footerConfig.navLinks.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      className="block text-[rgb(26_26_26)] hover:text-[rgb(26_26_26)] font-body transition-colors duration-300"
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            {/* Services */}
            <div className="flex flex-col items-center md:items-start">
              {footerConfig.serviceLinks.length > 0 && (
                <>
                  <p className="text-[rgb(26_26_26)] text-sm font-body uppercase tracking-widest mb-4">
                    {footerConfig.servicesLabel}
                  </p>
                  <nav aria-label="Services" className="space-y-3 flex flex-col items-center md:items-start">
                    {footerConfig.serviceLinks.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        className="block text-[rgb(26_26_26)] hover:underline font-body transition-colors duration-300"
                      >
                        {link.label}
                      </a>
                    ))}
                  </nav>
                </>
              )}
              {footerConfig.tagline && (
                <p className="mt-6 text-[rgb(26_26_26)] font-body text-sm whitespace-pre-line">
                  {footerConfig.tagline}
                </p>
              )}
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-softblack/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-[rgb(26_26_26)] font-body text-sm">
              {footerConfig.copyright || `\u00A9 ${new Date().getFullYear()} All rights reserved.`}
            </p>
            {footerConfig.bottomLinks.length > 0 && (
              <div className="flex items-center justify-center gap-6 text-[rgb(26_26_26)] font-body text-sm">
                {footerConfig.bottomLinks.map((link) => (
                  <a key={link.label} href={link.href} className="hover:text-[rgb(26_26_26)] transition-colors duration-300">
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Decorative gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-offwhite to-transparent pointer-events-none" />
    </footer>
  );
}
