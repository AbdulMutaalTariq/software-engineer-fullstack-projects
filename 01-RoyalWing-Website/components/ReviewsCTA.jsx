"use client";

import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import EstimateModal from "./EstimateModal";
import PremiumButton from "./PremiumButton";

export default function ReviewsCTA() {
  const { t } = useLanguage();
  const [estimateOpen, setEstimateOpen] = useState(false);

  return (
    <section className="relative w-full overflow-hidden bg-white">
      <div
        className="pointer-events-none absolute inset-0 bg-[#F3F4F6]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-white [clip-path:polygon(0_0,42%_0,28%_100%,0_100%)] rtl:[clip-path:polygon(58%_0,100%_0,100%_100%,72%_100%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[#E8EAED] [clip-path:polygon(68%_0,100%_0,100%_100%,55%_100%)] rtl:[clip-path:polygon(0_0,32%_0,45%_100%,0_100%)]"
        aria-hidden
      />

      <div className="relative z-10 site-container site-section flex flex-col items-center text-center">
        <p className="text-sm font-bold tracking-[2px] text-black uppercase md:text-base">
          {t.reviewsCta.eyebrow}
        </p>

        <a
          href="tel:+971551807757"
          className="mt-5 break-all text-[28px] leading-none font-extrabold tracking-tight text-[#111111] transition-colors duration-300 hover:text-[#F65F06] sm:text-[36px] md:break-normal md:text-[48px] lg:text-[56px]"
          dir="ltr"
        >
          {t.reviewsCta.phone}
        </a>

        <span className="mt-5 h-[2px] w-16 bg-[#F9A066]" aria-hidden />

        <p className="mt-5 text-base font-bold tracking-[1.5px] text-black uppercase md:text-lg">
          {t.reviewsCta.subheading}
        </p>

        <div className="relative mt-8 inline-flex">
          <PremiumButton
            icon={CalendarCheck}
            onClick={() => setEstimateOpen(true)}
            className="h-[52px] px-8 text-sm font-bold tracking-[0.5px] uppercase"
            ariaLabel={t.reviewsCta.bookAria}
          >
            {t.reviewsCta.cta}
          </PremiumButton>
        </div>
      </div>

      <EstimateModal
        open={estimateOpen}
        onClose={() => setEstimateOpen(false)}
        title={t.reviewsCta.cta}
        submitLabel={t.reviewsCta.cta}
      />
    </section>
  );
}
