"use client";

import Image from "next/image";
import { Phone } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";

export default function AboutHeroSection() {
  const { t } = useLanguage();
  const copy = t.pages.aboutPage.hero;

  return (
    <section className="relative w-full overflow-hidden bg-white">
      <div className="relative z-10 site-container py-16 sm:py-20 md:py-22 lg:py-24">
        <div className="flex flex-col items-stretch gap-12 lg:flex-row lg:items-stretch lg:gap-0">
          {/* Left content */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="flex w-full flex-col justify-center lg:w-[46%] lg:pe-10 xl:pe-14"
          >
            <div className="max-w-[650px]">
              <p className="text-[13px] font-semibold tracking-[0.14em] text-[#F65F06] uppercase">
                {copy.label}
              </p>
              <span
                className="mt-3 block h-[3px] w-[60px] bg-[#F65F06]"
                aria-hidden
              />

              <h1 className="mt-5 text-[28px] leading-[1.15] font-extrabold tracking-tight text-[#111111] sm:text-[36px] md:text-[40px] lg:text-[42px] xl:text-[44px]">
                {copy.title}
              </h1>

              <div className="mt-7 space-y-6 text-[15px] leading-[1.8] text-[#555555] sm:text-base">
                {copy.paragraphs.map((paragraph, index) => (
                  <p key={`about-hero-p-${index}`}>{paragraph}</p>
                ))}
              </div>

              <div className="mt-10">
                <PremiumButton
                  href="/contact"
                  variant="primary"
                  icon={Phone}
                  className="h-[48px] px-6 text-sm font-bold tracking-[0.5px] uppercase"
                  ariaLabel={copy.contactAria}
                >
                  {copy.contactUs}
                </PremiumButton>
              </div>
            </div>
          </motion.div>

          {/* Right image — diagonal split, full height, no overlap */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.12 }}
            className="relative w-full md:w-[92%] md:self-center lg:w-[54%] lg:self-stretch"
          >
            <div
              className="relative h-[300px] w-full overflow-hidden shadow-none sm:h-[380px] md:h-[440px] lg:h-full lg:min-h-[560px] lg:shadow-[-12px_0_40px_rgba(0,0,0,0.08)] xl:min-h-[600px] lg:[clip-path:polygon(8%_0,100%_0,100%_100%,0_100%)] rtl:lg:shadow-[12px_0_40px_rgba(0,0,0,0.08)] rtl:lg:[clip-path:polygon(0_0,92%_0,100%_100%,0_100%)]"
            >
              <Image
                src="/assets/about-hero-nardo-suv.webp"
                alt={copy.imageAlt}
                fill
                priority
                className="object-cover object-center contrast-[1.04] saturate-[1.02]"
                sizes="(max-width: 1024px) 100vw, 54vw"
              />

              {/* Soft white overlay ~18% */}
              <div
                className="pointer-events-none absolute inset-0 z-[1]"
                style={{ background: "rgba(255,255,255,0.18)" }}
                aria-hidden
              />

              {/* Subtle edge vignette */}
              <div
                className="pointer-events-none absolute inset-0 z-[2]"
                style={{
                  background:
                    "radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,0.22) 100%)",
                }}
                aria-hidden
              />

              {/* Soft fade into white at bottom */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-24 bg-gradient-to-t from-white via-white/70 to-transparent sm:h-28 lg:h-32"
                aria-hidden
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
