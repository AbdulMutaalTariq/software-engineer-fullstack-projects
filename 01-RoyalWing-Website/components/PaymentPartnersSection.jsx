"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";

const LOGOS = [
  {
    key: "tabby",
    src: "/assets/Tabby-cropped.svg",
    from: "left",
    scaleClass: "scale-100",
  },
  {
    key: "tamara",
    src: "/assets/Tamara.svg",
    from: "right",
    scaleClass: "scale-100",
  },
];

const ENTRANCE = {
  type: "spring",
  stiffness: 38,
  damping: 22,
  mass: 1.15,
};

export default function PaymentPartnersSection() {
  const { t } = useLanguage();
  const copy = t.paymentPartners;
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.3 });

  return (
    <section
      ref={sectionRef}
      className="payment-partners-section relative w-full overflow-hidden"
    >
      <div className="payment-partners-bg pointer-events-none absolute inset-0" aria-hidden />
      <div className="payment-partners-light pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative z-10 site-container flex min-h-screen flex-col justify-center py-[calc(5rem+20px)] sm:py-[calc(6rem+20px)] md:py-[calc(7rem+20px)]">
        <div className="mx-auto flex w-full max-w-[980px] flex-col items-center text-center">
          <h2
            data-shine={isInView ? "true" : "false"}
            className="payment-heading-shine text-[28px] leading-[1.15] font-extrabold tracking-tight text-white sm:text-[34px] md:text-[40px] lg:text-[44px]"
          >
            {copy.heading}
          </h2>

          <p className="mt-5 max-w-[640px] text-[15px] leading-[1.75] text-white/95 sm:text-base sm:leading-[1.8] md:text-lg">
            {copy.subtitle}
          </p>

          <div className="mt-14 flex w-full flex-col items-center justify-center gap-10 sm:mt-16 sm:flex-row sm:gap-16 md:mt-16 md:gap-20 lg:gap-24">
            {LOGOS.map((logo) => (
              <motion.div
                key={logo.key}
                initial={{
                  x: logo.from === "left" ? "-110vw" : "110vw",
                }}
                animate={
                  isInView
                    ? { x: 0 }
                    : { x: logo.from === "left" ? "-110vw" : "110vw" }
                }
                transition={ENTRANCE}
                className="payment-logo-wrap flex w-full max-w-[320px] flex-1 items-center justify-center sm:max-w-[340px]"
              >
                <div className="payment-logo-glow relative flex h-[120px] w-full items-center justify-center sm:h-[130px]">
                  <div
                    className={`relative h-[88px] w-full max-w-[300px] sm:h-[96px] sm:max-w-[320px] ${logo.scaleClass}`}
                  >
                    <Image
                      src={logo.src}
                      alt={copy[`${logo.key}Alt`]}
                      fill
                      className="object-contain object-center"
                      sizes="320px"
                      unoptimized
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
