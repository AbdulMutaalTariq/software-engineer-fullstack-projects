"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Calculator, Globe, Menu, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import EstimateModal from "./EstimateModal";
import PremiumButton from "./PremiumButton";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [estimateOpen, setEstimateOpen] = useState(false);
  const { t, toggleLocale } = useLanguage();
  const pathname = usePathname();

  const navLinks = [
    { label: t.navbar.home, href: "/" },
    { label: t.navbar.about, href: "/about" },
    { label: t.navbar.services, href: "/services" },
    { label: t.navbar.contact, href: "/contact" },
    { label: t.navbar.blog, href: "/blog" },
  ];

  function isActive(href) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function openEstimate() {
    setMobileOpen(false);
    setEstimateOpen(true);
  }

  return (
    <>
      <header className="relative z-[999] w-full border-b border-black/5 bg-white">
        <nav className="site-container flex h-[72px] items-center justify-between sm:h-[80px] md:h-[88px]">
          {/* Logo on angled background */}
          <Link
            href="/"
            className="relative flex h-full shrink-0 items-center transition-transform duration-250 ease-in-out hover:scale-[1.02]"
          >
            <span
              className="absolute top-0 -left-4 bottom-0 -z-10 w-[calc(100%+72px)] bg-[#F5F5F5] [clip-path:polygon(0_0,100%_0,calc(100%-28px)_100%,0_100%)] sm:-left-8 sm:w-[calc(100%+100px)] sm:[clip-path:polygon(0_0,100%_0,calc(100%-36px)_100%,0_100%)] md:-left-10 md:w-[calc(100%+128px)] md:[clip-path:polygon(0_0,100%_0,calc(100%-40px)_100%,0_100%)] rtl:left-auto rtl:-right-4 rtl:[clip-path:polygon(0_0,100%_0,100%_100%,28px_100%)] sm:rtl:-right-8 sm:rtl:[clip-path:polygon(0_0,100%_0,100%_100%,36px_100%)] md:rtl:-right-10 md:rtl:[clip-path:polygon(0_0,100%_0,100%_100%,40px_100%)]"
              aria-hidden
            />
            <Image
              src="/assets/royal-wing-logo.png"
              alt={t.navbar.logoAlt}
              width={260}
              height={84}
              className="h-[56px] w-auto md:h-[60px] lg:h-[80px]"
              priority
            />
          </Link>

          {/* Desktop menu */}
          <div className="hidden items-center gap-10 lg:flex">
            <ul className="flex items-center gap-10">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`text-base font-semibold tracking-[0.3px] transition-colors duration-250 hover:text-[#E83E01] ${
                        active ? "text-[#F65F06]" : "text-black"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={openEstimate}
                className="inline-flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-none bg-[#F65F06] px-4 text-sm font-bold tracking-[0.3px] text-white uppercase transition-colors duration-200 hover:bg-[#E83E01]"
                aria-label={t.navbar.estimate.ctaAria}
              >
                <Calculator className="h-[18px] w-[18px]" strokeWidth={2.25} />
                {t.navbar.estimate.cta}
              </button>

              <PremiumButton
                icon={Globe}
                onClick={toggleLocale}
                className="h-[42px] px-5 text-sm font-bold uppercase"
                ariaLabel={t.navbar.languageAria}
                noOffset={true}
              >
                {t.navbar.languageLabel}
              </PremiumButton>
            </div>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center text-black transition-colors duration-250 hover:text-[#E83E01] lg:hidden"
            aria-expanded={mobileOpen}
            aria-label={t.navbar.openMenu}
          >
            <Menu className="h-6 w-6" strokeWidth={2} />
          </button>
        </nav>

        {/* Mobile slide-in menu */}
        <div
          className={`fixed inset-0 z-[1000] bg-black transition-transform duration-300 ease-in-out lg:hidden ${
            mobileOpen
              ? "translate-x-0"
              : "ltr:translate-x-full rtl:-translate-x-full"
          }`}
        >
          <div className="flex h-[72px] items-center justify-between px-4 sm:h-[80px] sm:px-6 md:h-[88px] md:px-8">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="relative flex h-full items-center"
            >
              <span
                className="absolute top-0 -left-8 bottom-0 -z-10 w-[calc(100%+72px)] bg-white [clip-path:polygon(0_0,100%_0,calc(100%-32px)_100%,0_100%)] rtl:left-auto rtl:-right-8 rtl:[clip-path:polygon(0_0,100%_0,100%_100%,32px_100%)]"
                aria-hidden
              />
              <Image
                src="/assets/royal-wing-logo.png"
                alt={t.navbar.logoAlt}
                width={180}
                height={54}
                className="h-[50px] w-auto"
              />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center text-white transition-colors duration-250 hover:text-white/70"
              aria-label={t.navbar.closeMenu}
            >
              <X className="h-6 w-6" strokeWidth={2} />
            </button>
          </div>

          <div className="flex flex-col gap-1 overflow-y-auto px-4 pt-6 pb-10 sm:px-6 sm:pt-8 md:px-8">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-3.5 text-base font-semibold tracking-[0.3px] transition-colors duration-250 hover:bg-white/5 hover:text-[#E83E01] sm:py-4 sm:text-lg ${
                    active ? "text-[#F65F06]" : "text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="mt-6 flex w-full max-w-full flex-col gap-3">
              <button
                type="button"
                onClick={openEstimate}
                className="inline-flex h-[46px] w-fit items-center justify-center gap-2 rounded-none bg-[#F65F06] px-4 text-sm font-bold tracking-[0.3px] text-white uppercase transition-colors duration-200 hover:bg-[#E83E01]"
                aria-label={t.navbar.estimate.ctaAria}
              >
                <Calculator className="h-[18px] w-[18px]" strokeWidth={2.25} />
                {t.navbar.estimate.cta}
              </button>

              <div className="w-full max-w-full">
                <PremiumButton
                  icon={Globe}
                  onClick={() => {
                    toggleLocale();
                  }}
                  wrapperClassName="w-full max-w-full !self-stretch"
                  className="h-[46px] w-full max-w-full px-4 text-sm font-bold uppercase sm:px-5"
                  ariaLabel={t.navbar.languageAria}
                  noOffset={true}
                >
                  {t.navbar.languageLabel}
                </PremiumButton>
              </div>
            </div>
          </div>
        </div>
      </header>

      <EstimateModal
        open={estimateOpen}
        onClose={() => setEstimateOpen(false)}
      />
    </>
  );
}
