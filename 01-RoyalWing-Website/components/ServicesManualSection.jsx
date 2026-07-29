"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, ChevronDown, Phone } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import EstimateModal from "./EstimateModal";

const MANUAL_IMAGES = [
  "/assets/manual-01-general-repair.webp",
  "/assets/manual-02-brakes.webp",
  "/assets/manual-03-oil-change.webp",
  "/assets/manual-04-engine.webp",
  "/assets/manual-05-ac-repair.webp",
  "/assets/manual-06-tires.webp",
  "/assets/manual-07-transmission.webp",
  "/assets/manual-08-suspension.webp",
  "/assets/manual-09-diagnostics.webp",
  "/assets/manual-10-body.webp",
  "/assets/manual-11-parts.webp",
  "/assets/manual-12-glass.webp",
  "/assets/manual-13-pickup.webp",
];

function formatChapter(index) {
  return String(index + 1).padStart(2, "0");
}

function WhatsAppIcon({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.884 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function ManualContent({ item, labels, onBook }) {
  const rowBtnClass =
    "group/btn inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 border border-[#E5E7EB] bg-white px-2 text-[10px] font-bold tracking-[0.2px] text-[#111111] uppercase transition-colors duration-300 hover:border-[#F65F06] hover:bg-[#F65F06] hover:text-white sm:h-12 sm:gap-2 sm:px-3 sm:text-[11px] md:text-xs";

  return (
    <div className="flex flex-col">
      <div className="relative h-[200px] w-full shrink-0 overflow-hidden bg-[#F5F5F5] md:h-[400px]">
        <Image
          src={MANUAL_IMAGES[item.index]}
          alt={item.title}
          fill
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 60vw"
          priority={item.index === 0}
        />
      </div>

      <div className="flex flex-col justify-center px-4 py-5 sm:px-6 lg:px-8 lg:py-6 xl:px-10">
        {item.category ? (
          <p className="text-[12px] font-semibold tracking-[0.16em] text-[#E83E01] uppercase">
            {item.category}
          </p>
        ) : null}

        <h3
          className={`text-[24px] leading-[1.2] font-extrabold tracking-tight text-[#111111] sm:text-[28px] md:text-[32px] ${
            item.category ? "mt-3" : ""
          }`}
        >
          {item.title}
        </h3>

        <p className="mt-4 text-[15px] leading-[1.8] text-[#555555] sm:text-base">
          {item.description}
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-2">
          <a
            href="tel:+971551807757"
            className={rowBtnClass}
            aria-label={labels.callAria}
          >
            <Phone
              className="h-4 w-4 shrink-0 text-[#E53935] transition-colors duration-300 group-hover/btn:text-white sm:h-5 sm:w-5"
              strokeWidth={2.25}
              aria-hidden
            />
            <span>{labels.callNow}</span>
          </a>
          <a
            href="https://wa.me/971551807757"
            target="_blank"
            rel="noopener noreferrer"
            className={rowBtnClass}
            aria-label={`${labels.whatsappPrefix} ${item.title}`}
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366] transition-colors duration-300 group-hover/btn:text-white sm:h-5 sm:w-5" />
            <span>{labels.whatsapp}</span>
          </a>
          <button
            type="button"
            onClick={onBook}
            className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 bg-[#F65F06] px-2 text-[10px] font-bold tracking-[0.2px] text-white uppercase transition-colors duration-300 hover:bg-[#E83E01] sm:h-12 sm:gap-2 sm:px-3 sm:text-[11px] md:text-xs"
            aria-label={labels.bookServiceAria}
          >
            <Calendar
              className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"
              strokeWidth={2.25}
              aria-hidden
            />
            <span>{labels.bookService}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ServicesManualSection() {
  const { t } = useLanguage();
  const copy = t.pages.services.manual;
  const [activeIndex, setActiveIndex] = useState(0);
  const [estimateOpen, setEstimateOpen] = useState(false);

  const items = copy.items.map((item, index) => ({
    ...item,
    index,
  }));

  const active = items[activeIndex ?? 0];

  const labels = {
    callNow: copy.callNow,
    whatsapp: copy.whatsapp,
    bookService: copy.bookService,
    callAria: copy.callAria,
    bookServiceAria: copy.bookServiceAria,
    whatsappPrefix: copy.whatsappPrefix,
  };

  return (
    <section className="w-full bg-white">
      <div className="site-container pb-6 pt-2 sm:pb-7 sm:pt-3 md:pb-[1.875rem] md:pt-4">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="mx-auto max-w-[760px] text-center"
        >
          <p className="text-[13px] font-semibold tracking-[0.14em] text-[#E83E01] uppercase">
            {copy.label}
          </p>
          <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold tracking-tight text-[#111111] sm:text-[34px] md:text-[40px]">
            {copy.title}
          </h2>
          <p className="mt-5 text-[15px] leading-[1.75] text-[#555555] sm:text-base">
            {copy.description}
          </p>
        </motion.div>

        {/* Desktop / tablet manual */}
        <div className="mt-6 hidden overflow-hidden border border-[#E6E6E6] bg-white shadow-[0_18px_50px_rgba(0,0,0,0.08)] md:mt-7 md:grid md:grid-cols-[34%_66%] lg:grid-cols-[30%_70%]">
          <nav
            aria-label={copy.navAria}
            className="border-e border-[#E6E6E6] bg-[#FAFAFA]"
          >
            <ul className="flex flex-col">
              {items.map((item, index) => {
                const isActive = index === activeIndex;
                const num = formatChapter(index);

                return (
                  <motion.li
                    key={`manual-nav-${index}`}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(index * 0.03, 0.36),
                      ease: "easeOut",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      className={`group flex w-full items-center gap-3 border-s-[3px] px-4 py-3 text-start transition-all duration-[280ms] ease-out lg:px-5 lg:py-3.5 ${
                        isActive
                          ? "border-s-[#F65F06] bg-[#F65F06] font-bold text-white"
                          : "border-s-transparent bg-white text-[#111111] hover:border-s-[#F65F06] hover:bg-[#F65F06] hover:font-bold hover:text-white"
                      } ${index < items.length - 1 ? "border-b border-[#E6E6E6]" : ""}`}
                      aria-current={isActive ? "true" : undefined}
                    >
                      <span
                        className={`shrink-0 font-mono text-[12px] tracking-[0.06em] transition-colors duration-[280ms] ease-out lg:text-[13px] ${
                          isActive
                            ? "text-white"
                            : "text-[#888888] group-hover:text-white"
                        }`}
                      >
                        {num}
                      </span>
                      <span className="text-[13px] leading-snug transition-colors duration-[280ms] ease-out lg:text-[15px]">
                        {item.title}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </ul>
          </nav>

          <div className="relative min-h-[420px] bg-white md:min-h-[640px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex ?? 0}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="w-full"
              >
                <ManualContent
                  item={active}
                  labels={labels}
                  onBook={() => setEstimateOpen(true)}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Mobile accordion */}
        <div className="mt-6 space-y-3 md:hidden">
          {items.map((item, index) => {
            const isOpen = index === activeIndex;
            const num = formatChapter(index);

            return (
              <div
                key={`manual-acc-${index}`}
                className={`overflow-hidden border border-[#E6E6E6] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.04)] transition-colors duration-[280ms] ${
                  isOpen ? "border-[#F65F06]" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((current) =>
                      current === index ? null : index,
                    )
                  }
                  className={`group flex w-full items-center gap-3 border-s-[3px] px-4 py-4 text-start transition-all duration-[280ms] ease-out ${
                    isOpen
                      ? "border-s-[#F65F06] bg-[#F65F06] text-white"
                      : "border-s-transparent bg-white text-[#111111] hover:border-s-[#F65F06] hover:bg-[#F65F06] hover:text-white"
                  }`}
                  aria-expanded={isOpen}
                >
                  <span
                    className={`shrink-0 font-mono text-[13px] transition-colors duration-[280ms] ease-out ${
                      isOpen
                        ? "font-bold text-white"
                        : "text-[#888888] group-hover:text-white"
                    }`}
                  >
                    {num}
                  </span>
                  <span
                    className={`flex-1 text-[14px] leading-snug transition-colors duration-[280ms] ease-out ${
                      isOpen
                        ? "font-bold text-white"
                        : "font-medium group-hover:font-bold group-hover:text-white"
                    }`}
                  >
                    {item.title}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-all duration-[280ms] ease-out ${
                      isOpen
                        ? "rotate-180 text-white"
                        : "text-[#F65F06] group-hover:text-white"
                    }`}
                    strokeWidth={2}
                    aria-hidden
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      key={`panel-${index}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[#E6E6E6]">
                        <ManualContent
                          item={item}
                          labels={labels}
                          onBook={() => setEstimateOpen(true)}
                        />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      <EstimateModal
        open={estimateOpen}
        onClose={() => setEstimateOpen(false)}
        title={copy.bookService}
        submitLabel={copy.bookService}
      />
    </section>
  );
}
