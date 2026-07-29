"use client";

import Image from "next/image";
import { Clock, Mail } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import ContactForm from "./ContactForm";

export default function ContactIntroSection() {
  const { t } = useLanguage();
  const c = t.contact;

  return (
    <section className="w-full bg-white">
      <div className="site-container site-section">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-3">
          <div className="flex min-h-[240px] flex-col border border-[#E5E7EB] bg-white p-5 sm:min-h-[260px] sm:p-6 md:min-h-[280px] md:p-8 lg:p-9">
            <Mail
              className="h-7 w-7 text-[#111111]"
              strokeWidth={1.5}
              aria-hidden
            />

            <h2 className="mt-4 text-[20px] leading-tight font-bold tracking-[1px] text-[#111111] uppercase md:text-[22px]">
              {c.contactInfo}
            </h2>

            <p className="mt-3 max-w-[420px] text-[14px] leading-[1.7] text-[#6B7280]">
              {c.contactDesc}
            </p>

            <div className="mt-auto space-y-2.5 pt-6 text-[14px] leading-[1.65]">
              <p className="text-[#6B7280]">
                <span className="font-semibold text-[#F65F06]">
                  {c.addressLabel}
                </span>{" "}
                {c.address}
              </p>
              <p className="text-[#6B7280]">
                <span className="font-semibold text-[#F65F06]">{c.callUs}</span>{" "}
                <a
                  href="tel:+971551807757"
                  className="transition-colors hover:text-[#F65F06]"
                  dir="ltr"
                >
                  {c.phone}
                </a>
              </p>
              <p className="text-[#6B7280]">
                <span className="font-semibold text-[#F65F06]">
                  {c.emailLabel}
                </span>{" "}
                <a
                  href="mailto:support@royalwing.org"
                  className="transition-colors hover:text-[#F65F06]"
                  dir="ltr"
                >
                  {c.email}
                </a>
              </p>
            </div>
          </div>

          <div className="flex min-h-[240px] flex-col bg-[#F65F06] p-5 sm:min-h-[260px] sm:p-6 md:min-h-[280px] md:p-8 lg:p-9">
            <Clock
              className="h-7 w-7 text-white"
              strokeWidth={1.5}
              aria-hidden
            />

            <h2 className="mt-4 text-[20px] leading-tight font-bold tracking-[1px] text-white uppercase md:text-[22px]">
              {c.openingHours}
            </h2>

            <div className="mt-6 flex flex-1 flex-col justify-center gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
              <p className="max-w-[280px] text-[14px] leading-[1.7] text-white/95">
                {c.hoursDesc}
              </p>

              <div className="shrink-0">
                <p className="text-xs font-semibold tracking-[2px] text-white uppercase">
                  {c.days}
                </p>
                <div className="mt-2 h-px w-full max-w-[200px] bg-white/60" />
                <p className="mt-2.5 text-[22px] leading-none font-bold tracking-tight text-white sm:text-[24px] md:text-[28px] lg:text-[30px]">
                  {c.hours}
                </p>
              </div>
            </div>
          </div>

          <div className="relative min-h-[220px] overflow-hidden md:min-h-[280px]">
            <Image
              src="/assets/contact-garage.webp"
              alt={c.imageAlt}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>

          <div className="flex min-h-[240px] flex-col border border-[#E5E7EB] bg-white p-5 sm:min-h-[260px] sm:p-6 md:min-h-[280px] md:p-8 lg:p-9">
            <h2 className="text-[20px] leading-tight font-bold tracking-[1px] text-[#111111] uppercase md:text-[22px]">
              {c.formHeading}
            </h2>

            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
