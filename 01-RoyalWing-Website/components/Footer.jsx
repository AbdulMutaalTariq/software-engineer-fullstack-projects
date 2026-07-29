"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FaFacebookF,
  FaLinkedinIn,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import { useLanguage } from "@/context/LanguageContext";

const SOCIALS = [
  { label: "Facebook", href: "#", Icon: FaFacebookF },
  { label: "Twitter", href: "#", Icon: FaXTwitter },
  { label: "Youtube", href: "#", Icon: FaYoutube },
  { label: "LinkedIn", href: "#", Icon: FaLinkedinIn },
];

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="relative w-full overflow-hidden bg-black text-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <motion.div
          className="absolute -top-24 -start-20 h-64 w-64 rounded-full bg-[#F65F06]/18 blur-[95px]"
          animate={{
            x: [0, 20, 0],
            y: [0, 15, 0],
            scale: [1, 1.1, 1],
            opacity: [0.2, 0.35, 0.2],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-1/3 -end-16 h-72 w-72 rounded-full bg-[#F65F06]/15 blur-[100px]"
          animate={{
            x: [0, -18, 0],
            y: [0, 22, 0],
            scale: [1, 1.12, 1],
            opacity: [0.15, 0.3, 0.15],
          }}
          transition={{
            duration: 11,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
        />
        <motion.div
          className="absolute -bottom-28 start-1/3 h-80 w-80 rounded-full bg-[#F65F06]/12 blur-[105px]"
          animate={{
            x: [0, 25, 0],
            y: [0, -12, 0],
            scale: [1, 1.08, 1],
            opacity: [0.12, 0.25, 0.12],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.5,
          }}
        />
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(246,95,6,0.1),transparent_55%)]"
          animate={{ opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="relative z-10 site-container site-section">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 sm:gap-12 lg:grid-cols-[1.15fr_1.2fr_0.95fr_0.95fr] lg:items-start lg:gap-x-14">
          <div>
            <Link href="/" className="inline-block">
              <Image
                src="/assets/footerlogo.png"
                alt={t.footer.logoAlt}
                width={140}
                height={48}
                className="h-auto w-[120px] sm:w-[140px]"
              />
            </Link>

            <p className="mt-6 max-w-[320px] text-[15px] leading-[1.8] text-white/90 sm:mt-7 sm:text-[16px] sm:leading-[1.9]">
              {t.footer.description}
            </p>

            <div className="mt-8 flex items-center gap-5">
              {SOCIALS.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="text-white transition-colors duration-300 hover:text-[#F65F06]"
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[22px] leading-none font-bold text-white sm:text-[24px] md:text-[28px]">
              {t.footer.contactInfo}
            </h3>

            <div className="mt-6 flex flex-col gap-4 text-[15px] leading-[1.75] text-white/90 sm:mt-8 sm:gap-5 sm:text-[16px]">
              <p>{t.footer.address}</p>
              <p>
                {t.footer.callUs}{" "}
                <a
                  href="tel:+971551807757"
                  className="transition-colors duration-300 hover:text-[#F65F06]"
                  dir="ltr"
                >
                  {t.footer.phone}
                </a>
              </p>
              <p>
                {t.footer.emailLabel}{" "}
                <a
                  href="mailto:support@royalwing.org"
                  className="transition-colors duration-300 hover:text-[#F65F06]"
                  dir="ltr"
                >
                  {t.footer.email}
                </a>
              </p>
              <p>{t.footer.hours}</p>
            </div>
          </div>

          <div>
            <h3 className="text-[22px] leading-none font-bold text-white sm:text-[24px] md:text-[28px]">
              {t.footer.ourServices}
            </h3>

            <ul className="mt-6 flex flex-col gap-[16px] sm:mt-8 sm:gap-[18px]">
              {t.footer.servicesCol1.map((service) => (
                <li key={service}>
                  <Link
                    href="/#services"
                    className="text-[15px] leading-[1.5] text-white/90 transition-colors duration-300 hover:text-[#F65F06] sm:text-[16px]"
                  >
                    {service}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[22px] leading-none font-bold text-white sm:text-[24px] md:text-[28px] lg:sr-only">
              {t.footer.moreServices}
            </h3>
            <ul className="mt-6 flex flex-col gap-[16px] sm:mt-8 sm:gap-[18px] lg:mt-[52px]">
              {t.footer.servicesCol2.map((service) => (
                <li key={service}>
                  <Link
                    href="/#services"
                    className="text-[15px] leading-[1.5] text-white/90 transition-colors duration-300 hover:text-[#F65F06] sm:text-[16px]"
                  >
                    {service}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/[0.12] pt-5 md:mt-12 md:pt-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-[13px] text-white sm:text-[14px]">
              {t.footer.copyright}
            </p>
            <p className="text-[13px] text-white sm:text-[14px]">
              {t.footer.designedBy}{" "}
              <a
                href="https://www.digitaldive.net/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#F65F06] transition-opacity duration-200 hover:opacity-85"
              >
                {t.footer.designer}
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
