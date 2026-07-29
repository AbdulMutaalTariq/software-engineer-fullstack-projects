"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";

export default function AboutGarageSection() {
  const { t } = useLanguage();
  const [showAllPoints, setShowAllPoints] = useState(false);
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
        <div className="flex flex-col gap-8 sm:gap-10 lg:flex-row lg:items-start lg:gap-10 xl:gap-0">
          {/* Left — Why Choose Us */}
          <div className="w-full lg:w-[48%]">
            <h2 className="text-[32px] leading-[1.1] font-extrabold text-black sm:text-[36px] md:text-[40px]">
              {t.about.heading}
            </h2>

            <div className="mt-5 max-w-[540px] space-y-4 text-[14px] leading-[1.7] text-black sm:space-y-5 sm:text-[15px] sm:leading-[1.8] md:text-base">
              <p>{t.about.intro}</p>

              <ol className="flex flex-col gap-3.5 text-[15px] leading-[1.75] sm:gap-4 sm:text-base sm:leading-[1.8] md:text-[17px] md:leading-[1.85]">
                {t.about.points.map((point, index) => {
                  const isExtra = index >= 3;
                  return (
                    <li
                      key={point.title}
                      className={`text-black ${
                        isExtra
                          ? showAllPoints
                            ? "block"
                            : "hidden md:block"
                          : "block"
                      }`}
                    >
                      <span className="font-bold text-black">
                        {index + 1}. {point.title}:
                      </span>{" "}
                      <span className="font-normal text-black">
                        {point.text}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <button
                type="button"
                onClick={() => setShowAllPoints((v) => !v)}
                className="mt-1 text-[14px] font-bold text-[#F65F06] transition-colors duration-200 hover:text-[#E83E01] md:hidden"
              >
                {showAllPoints ? t.about.readLess : t.about.readMore}
              </button>
            </div>

            <PremiumButton
              href="/about"
              icon={ArrowRight}
              wrapperClassName="mt-8 w-full sm:w-auto"
              className="h-[52px] w-full px-7 text-sm font-bold tracking-wide uppercase sm:w-auto"
              ariaLabel={t.about.learnMoreAria}
            >
              {t.about.learnMore}
            </PremiumButton>
          </div>

          {/* Right — video */}
          <div className="w-full lg:w-[52%]">
            <div className="overflow-hidden bg-white shadow-[0_25px_60px_rgba(0,0,0,0.08)]">
              <div className="relative h-[400px] w-full overflow-hidden sm:h-[440px] lg:h-[580px]">
                <video
                  ref={videoRef}
                  className="block h-full w-full object-cover"
                  src="/assets/about.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  aria-label={t.about.imageAlt}
                />
                <div
                  className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/55 via-black/10 to-transparent"
                  aria-hidden
                />
                <p className="absolute bottom-3 start-3 z-[2] text-[22px] leading-none font-bold text-white sm:bottom-4 sm:start-4 sm:text-[28px] md:text-[38px]">
                  {t.about.whatWeOffer}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
