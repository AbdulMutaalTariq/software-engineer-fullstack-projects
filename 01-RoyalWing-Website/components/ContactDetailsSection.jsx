"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";

export default function ContactDetailsSection() {
  const { t } = useLanguage();
  const copy = t.pages.contact;

  const detailCards = [
    {
      icon: MapPin,
      label: copy.detailsAddressLabel,
      value: copy.detailsAddress,
    },
    {
      icon: Phone,
      label: copy.detailsCallLabel,
      value: copy.detailsPhone,
      href: "tel:+971551807757",
    },
    {
      icon: Mail,
      label: copy.detailsEmailLabel,
      value: copy.detailsEmail,
      href: "mailto:support@royalwing.org",
    },
  ];

  return (
    <section className="w-full bg-[#FAFAFA]">
      <div className="site-container site-section">
        <div className="mx-auto max-w-[700px] text-center">
          <h2 className="text-[28px] leading-[1.15] font-extrabold tracking-tight text-[#111111] sm:text-[34px] md:text-[40px]">
            {copy.detailsTitle}
          </h2>
        </div>

        <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 md:mt-10 md:grid-cols-2 lg:grid-cols-3">
          {detailCards.map((card, index) => {
            const Icon = card.icon;
            const delays = [0, 0.15, 0.3];
            const inner = (
              <div className="contact-detail-card__content">
                <span className="contact-detail-card__icon">
                  <Icon size={22} strokeWidth={1.85} aria-hidden />
                </span>
                <p className="contact-detail-card__label">{card.label}</p>
                <p className="contact-detail-card__value">{card.value}</p>
              </div>
            );

            const motionProps = {
              initial: { opacity: 0, y: 28 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true, amount: 0.3 },
              transition: {
                duration: 0.55,
                delay: delays[index] ?? 0,
                ease: [0.22, 1, 0.36, 1],
              },
            };

            if (card.href) {
              return (
                <motion.div key={card.label} className="h-full" {...motionProps}>
                  <a
                    href={card.href}
                    className="contact-detail-card"
                    dir="ltr"
                  >
                    {inner}
                  </a>
                </motion.div>
              );
            }

            return (
              <motion.div key={card.label} className="h-full" {...motionProps}>
                <div className="contact-detail-card">{inner}</div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
