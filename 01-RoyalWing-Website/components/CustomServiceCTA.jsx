"use client";

import { useEffect, useRef } from "react";
import { Phone } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";

export default function CustomServiceCTA() {
  const { t } = useLanguage();
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    const playPromise = video.play();
    if (playPromise?.catch) {
      playPromise.catch(() => {});
    }
  }, []);

  return (
    <section className="w-full bg-white">
      <div className="site-container site-section">
        <div className="relative flex flex-col overflow-hidden bg-[#111111] md:grid md:min-h-[380px] md:grid-cols-2 lg:min-h-[420px]">
          {/* Video — stacked below content on mobile, full underlay on md+ */}
          <div className="relative order-2 h-[220px] w-full shrink-0 overflow-hidden sm:h-[260px] md:absolute md:inset-0 md:order-none md:h-auto">
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full scale-[1.12] object-cover object-[center_40%] grayscale-[30%] contrast-110 md:object-[55%_40%]"
              src="/assets/towe.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label={t.customCta.imageAlt}
            />
            <div className="absolute inset-0 bg-black/20" aria-hidden />
          </div>

          {/* Orange content panel — full width column on mobile */}
          <div className="relative z-10 order-1 flex w-full flex-col justify-center bg-[#F65F06] px-4 py-8 pb-12 sm:px-6 sm:py-10 sm:pb-14 md:order-none md:w-auto md:col-span-1 md:px-10 md:py-12 md:pe-10 md:pb-14 md:[clip-path:polygon(0_0,100%_0,82%_100%,0_100%)] lg:px-14 lg:py-14 lg:pb-16 rtl:md:ms-auto rtl:md:[clip-path:polygon(0_0,100%_0,100%_100%,18%_100%)]">
            <h2 className="max-w-[280px] text-[22px] leading-tight font-bold text-white sm:max-w-[340px] sm:text-[28px] md:max-w-[420px] md:text-[36px] lg:text-[40px]">
              {t.customCta.heading}
            </h2>

            <span className="mt-4 h-[2px] w-14 bg-white" aria-hidden />

            <p className="mt-4 max-w-[240px] text-[13px] leading-[1.7] text-white/95 sm:mt-5 sm:max-w-[320px] sm:text-[15px] sm:leading-[1.8] md:max-w-[400px] md:text-base">
              {t.customCta.description}
            </p>

            <div className="relative z-10 mt-7 inline-flex w-fit max-w-full self-start sm:mt-8">
              <PremiumButton
                href="tel:+971551807757"
                variant="outline"
                icon={Phone}
                className="h-[48px] max-w-full px-3 text-[11px] font-bold tracking-[0.5px] uppercase sm:h-[50px] sm:px-6 sm:text-sm"
                ariaLabel={t.customCta.aria}
              >
                {t.customCta.cta}
              </PremiumButton>
            </div>
          </div>

          {/* Spacer column so grid height holds on desktop */}
          <div className="hidden md:block" aria-hidden />
        </div>
      </div>
    </section>
  );
}
