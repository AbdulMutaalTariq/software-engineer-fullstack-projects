"use client";

import { ExternalLink } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";

const MAPS_LINK = "https://maps.app.goo.gl/JisRB2PcL8RVh8tG8";
const MAP_EMBED_SRC =
  "https://maps.google.com/maps?q=Royal%20Wing%20Auto%20General%20Repairing%2044%2022st%20Ras%20Al%20Khor%20Industrial%20Area%202%20Dubai&t=&z=15&ie=UTF8&iwloc=&output=embed";

export default function ContactMapSection() {
  const { t } = useLanguage();
  const copy = t.pages.contact;

  return (
    <section className="w-full bg-white">
      <div className="site-container py-8 sm:py-10 md:py-12">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-end sm:justify-between sm:text-start">
          <div>
            <h2 className="text-[28px] leading-[1.15] font-extrabold tracking-tight text-[#111111] sm:text-[34px] md:text-[40px]">
              {copy.visitTitle}
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-[1.75] text-[#555555]">
              {copy.visitDesc}
            </p>
          </div>

          <PremiumButton
            href={MAPS_LINK}
            target="_blank"
            rel="noopener noreferrer"
            variant="primary"
            icon={ExternalLink}
            className="h-[48px] px-6 text-sm font-bold tracking-[0.5px] uppercase"
            ariaLabel={copy.openMapsAria}
          >
            {copy.openMaps}
          </PremiumButton>
        </div>
      </div>

      <div className="mt-6 w-full overflow-hidden border-y border-[#E5E5E5]">
        <iframe
          title={copy.mapAria}
          src={MAP_EMBED_SRC}
          className="h-[360px] w-full border-0 sm:h-[440px] lg:h-[520px]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
    </section>
  );
}
