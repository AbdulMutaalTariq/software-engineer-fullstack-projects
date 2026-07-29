"use client";

import { Briefcase, Check, Phone, User } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";

function ColumnIcon({ icon: Icon, className = "" }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-white/80 ${className}`}
    >
      <Icon className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" strokeWidth={2} aria-hidden />
    </span>
  );
}

export default function AppointmentCTA() {
  const { t } = useLanguage();
  const copy = t.appointmentCta;

  return (
    <section className="w-full bg-white">
      <div className="site-container site-section">
        <div className="bg-[#F65F06]">
          <div className="grid grid-cols-1 divide-y divide-[#D45005] md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
            {/* Column 1 — Appointment */}
            <div className="flex flex-col justify-center px-4 py-5 sm:px-5 sm:py-6 md:px-5 md:py-8 lg:px-7">
              <div className="flex items-center gap-2.5 md:flex-col md:items-start md:gap-0">
                <ColumnIcon
                  icon={Phone}
                  className="h-8 w-8 md:h-9 md:w-9"
                />
                <h3 className="text-[16px] leading-tight font-bold text-white sm:text-[17px] md:mt-3.5 md:text-[18px] lg:text-[19px]">
                  {copy.appointmentTitle}
                </h3>
              </div>

              <p className="mt-2.5 text-[12px] leading-[1.55] text-white/90 sm:mt-3 sm:text-[13px] md:mt-3 md:max-w-[300px] md:text-[13px] md:leading-[1.65]">
                {copy.appointmentText}
              </p>

              <div className="mt-3.5 sm:mt-4 md:mt-5">
                <PremiumButton
                  href="/contact"
                  variant="white"
                  icon={Phone}
                  className="h-[40px] px-4 text-[11px] font-bold tracking-[0.5px] uppercase sm:h-[42px] sm:px-5 sm:text-xs md:h-[44px] md:text-sm"
                  ariaLabel={copy.contactAria}
                >
                  {copy.contactCta}
                </PremiumButton>
              </div>
            </div>

            {/* Column 2 — Working Hours */}
            <div className="flex flex-col justify-center px-4 py-5 sm:px-5 sm:py-6 md:px-5 md:py-8 lg:px-7">
              <div className="flex items-center gap-2.5 md:flex-col md:items-start md:gap-0">
                <ColumnIcon
                  icon={Briefcase}
                  className="h-8 w-8 md:h-9 md:w-9"
                />
                <h3 className="text-[16px] leading-tight font-bold text-white sm:text-[17px] md:mt-3.5 md:text-[18px] lg:text-[19px]">
                  {copy.hoursTitle}
                </h3>
              </div>

              <ul className="mt-2.5 flex flex-col gap-1.5 sm:mt-3 sm:gap-2 md:mt-3.5">
                <li className="flex items-start gap-2 text-[12px] leading-[1.5] text-white/90 sm:text-[13px]">
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  <span>{copy.weekdayHours}</span>
                </li>
                <li className="flex items-start gap-2 text-[12px] leading-[1.5] text-white/90 sm:text-[13px]">
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  <span>{copy.fridayHours}</span>
                </li>
              </ul>
            </div>

            {/* Column 3 — Emergency */}
            <div className="flex flex-col justify-center px-4 py-5 sm:px-5 sm:py-6 md:px-5 md:py-8 lg:px-7">
              <div className="flex items-center gap-2.5 md:flex-col md:items-start md:gap-0">
                <ColumnIcon
                  icon={User}
                  className="h-8 w-8 md:h-9 md:w-9"
                />
                <h3 className="text-[16px] leading-tight font-bold text-white sm:text-[17px] md:mt-3.5 md:text-[18px] lg:text-[19px]">
                  {copy.emergencyTitle}
                </h3>
              </div>

              <a
                href="tel:+971551807757"
                className="mt-2.5 text-[16px] leading-tight font-bold text-white transition-opacity duration-200 hover:opacity-85 sm:mt-3 sm:text-[17px] md:mt-3.5 md:text-[18px] lg:text-[19px]"
                dir="ltr"
              >
                {copy.phone}
              </a>

              <a
                href="tel:+971551807757"
                className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.5px] text-white uppercase transition-opacity duration-200 hover:opacity-85 sm:mt-2.5 sm:text-xs md:mt-3 md:text-sm"
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
                {copy.callNow}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
