"use client";

import Image from "next/image";
import { Phone } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";
import ContactDetailsSection from "./ContactDetailsSection";
import ContactIntroSection from "./ContactIntroSection";
import ContactMapSection from "./ContactMapSection";
import PremiumButton from "./PremiumButton";

export default function ContactPageContent() {
  const { t } = useLanguage();
  const copy = t.pages.contact;

  return (
    <>
      {/* SECTION 1 — Hero */}
      <section className="relative w-full overflow-hidden bg-white">
        <div className="relative z-10 site-container py-10 sm:py-12 lg:py-14">
          <div className="flex flex-col items-stretch gap-10 lg:flex-row lg:items-stretch lg:gap-0">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="flex w-full flex-col justify-center lg:w-[45%] lg:pe-10 xl:pe-14"
            >
              <div className="max-w-[650px]">
                <p className="text-[13px] font-semibold tracking-[0.14em] text-[#F65F06] uppercase">
                  {copy.heroLabel}
                </p>
                <span
                  className="mt-3 block h-[3px] w-[60px] bg-[#F65F06]"
                  aria-hidden
                />

                <div className="mt-8">
                  <PremiumButton
                    href="tel:+971551807757"
                    variant="primary"
                    icon={Phone}
                    className="h-[48px] px-6 text-sm font-bold tracking-[0.5px] uppercase"
                    ariaLabel={copy.callNowAria}
                  >
                    {copy.callNow}
                  </PremiumButton>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.12 }}
              className="relative w-full md:w-[92%] md:self-center lg:w-[55%] lg:self-stretch"
            >
              <div className="relative h-[280px] w-full overflow-hidden shadow-none sm:h-[340px] md:h-[400px] lg:h-full lg:min-h-[440px] lg:shadow-[-12px_0_40px_rgba(0,0,0,0.08)] xl:min-h-[480px] lg:[clip-path:polygon(8%_0,100%_0,100%_100%,0_100%)] rtl:lg:shadow-[12px_0_40px_rgba(0,0,0,0.08)] rtl:lg:[clip-path:polygon(0_0,92%_0,100%_100%,0_100%)]">
                <Image
                  src="/assets/contact-hero-workshop.webp"
                  alt={copy.heroImageAlt}
                  fill
                  priority
                  className="object-cover object-center contrast-[1.04] saturate-[1.02]"
                  sizes="(max-width: 1024px) 100vw, 55vw"
                />
                <div
                  className="pointer-events-none absolute inset-0 z-[1]"
                  style={{ background: "rgba(255,255,255,0.16)" }}
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-20 bg-gradient-to-t from-white via-white/70 to-transparent sm:h-24"
                  aria-hidden
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <ContactDetailsSection />
      <ContactIntroSection />
      <ContactMapSection />
    </>
  );
}
