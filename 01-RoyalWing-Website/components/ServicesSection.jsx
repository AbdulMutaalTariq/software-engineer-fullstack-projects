"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Phone } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay } from "swiper/modules";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";
import "swiper/css";

const PANEL_H = "h-[440px] xl:h-[460px]";

function CallButton({ className = "", label, ariaLabel }) {
  return (
    <PremiumButton
      href="tel:+971551807757"
      variant="white"
      icon={Phone}
      wrapperClassName={`${className.includes("w-full") ? "w-full sm:w-auto" : ""}`}
      className={`h-[48px] px-7 text-sm font-bold tracking-[0.5px] uppercase ${className}`}
      ariaLabel={ariaLabel}
    >
      {label}
    </PremiumButton>
  );
}

function ServiceNavButton({ direction, onClick, label }) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-none border border-[#F65F06] bg-white text-[#F65F06] transition-colors duration-200 hover:bg-[#F65F06] hover:text-white"
    >
      <Icon className="h-5 w-5 rtl:rotate-180" strokeWidth={2.25} aria-hidden />
    </button>
  );
}

function ServiceCopy({
  service,
  callLabel,
  callAria,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
}) {
  return (
    <div className="flex h-full flex-col justify-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={service.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-[28px] leading-none font-bold tracking-tight text-[#F65F06]">
            {service.id}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
        <AnimatePresence mode="wait">
          <motion.h3
            key={`${service.id}-title`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0 flex-1 text-[26px] leading-tight font-bold tracking-[1px] text-[#111111] uppercase"
          >
            {service.title}
          </motion.h3>
        </AnimatePresence>

        <div className="flex shrink-0 items-center gap-2">
          <ServiceNavButton
            direction="prev"
            onClick={onPrev}
            label={prevLabel}
          />
          <ServiceNavButton
            direction="next"
            onClick={onNext}
            label={nextLabel}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${service.id}-body`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="mt-3 block h-[2px] w-14 bg-[#F65F06]" aria-hidden />

          <p className="mt-3 text-sm font-semibold tracking-[0.4px] text-[#F65F06]">
            {service.subtitle}
          </p>

          <p className="mt-5 max-w-[460px] text-[15px] leading-[1.8] text-[#444444]">
            {service.description}
          </p>

          <div className="mt-8">
            <CallButton label={callLabel} ariaLabel={callAria} />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function DesktopStickyServices({
  services,
  heading,
  intro,
  callLabel,
  callAria,
  prevLabel,
  nextLabel,
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (activeIndex >= services.length) {
    setActiveIndex(0);
  }

  function goPrev() {
    const total = services.length;
    if (!total) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }

  function goNext() {
    const total = services.length;
    if (!total) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }

  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (services.length < 2 || isPaused) return undefined;

    const timer = window.setInterval(() => {
      const total = services.length;
      setActiveIndex((prev) => (prev + 1) % total);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [services.length, isPaused]);

  const active = services[activeIndex] ?? services[0];
  if (!active) return null;

  return (
    <div className="relative hidden lg:block">
      <div className="sticky top-[100px]">
        <div className="mb-8 max-w-[720px]">
          <h2 className="text-[40px] leading-[1.1] font-bold text-[#111111] xl:text-[44px]">
            {heading}
          </h2>
          <p className="mt-5 text-base leading-[1.8] text-[#555555]">{intro}</p>
        </div>

        <div
          className="grid grid-cols-2 border-2 border-[#F65F06]"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            className={`flex ${PANEL_H} flex-col justify-center border-e-2 border-[#F65F06] bg-white px-10 xl:px-12`}
          >
            <ServiceCopy
              service={active}
              callLabel={callLabel}
              callAria={callAria}
              onPrev={goPrev}
              onNext={goNext}
              prevLabel={prevLabel}
              nextLabel={nextLabel}
            />
          </div>

          <div className={`relative ${PANEL_H} overflow-hidden`}>
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 1.01 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                <Image
                  src={active.image}
                  alt={active.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1400px) 50vw, 700px"
                  priority
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          {services.map((service, index) => (
            <div
              key={service.id}
              className={`h-[3px] transition-all duration-300 ${
                index === activeIndex
                  ? "w-10 bg-[#F65F06]"
                  : "w-6 bg-[#F65F06]/25"
              }`}
              aria-hidden
            />
          ))}
          <span className="ms-2 text-sm font-semibold text-[#111111]">
            {active.id} / 0{services.length}
          </span>
        </div>
      </div>
    </div>
  );
}

function MobileServicesCarousel({
  services,
  heading,
  intro,
  callLabel,
  callAria,
  prevLabel,
  nextLabel,
  dir,
}) {
  const swiperRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="lg:hidden">
      <div className="mb-8 max-w-[720px]">
        <h2 className="text-[28px] leading-[1.1] font-bold text-[#111111] sm:text-[32px] md:text-[40px]">
          {heading}
        </h2>
        <p className="mt-5 text-[15px] leading-[1.75] text-[#555555] sm:text-base sm:leading-[1.8]">
          {intro}
        </p>
      </div>

      <Swiper
        key={dir}
        dir={dir}
        modules={[Navigation, Autoplay]}
        loop
        autoplay={{
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        onSlideChange={(swiper) => {
          const index = swiper.realIndex;
          queueMicrotask(() => setActiveIndex(index));
        }}
        spaceBetween={16}
        slidesPerView={1}
        grabCursor
        className="!overflow-visible"
      >
        {services.map((service) => (
          <SwiperSlide key={service.id} className="!h-auto">
            <article className="flex h-full flex-col overflow-hidden border-2 border-[#F65F06] bg-white">
              <div className="relative h-[200px] w-full sm:h-[240px] md:h-[280px]">
                <Image
                  src={service.image}
                  alt={service.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>

              <div className="flex flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
                <p className="text-[22px] leading-none font-bold text-[#F65F06] sm:text-[24px]">
                  {service.id}
                </p>
                <h3 className="mt-3 text-[18px] font-bold tracking-[1px] text-[#111111] uppercase sm:text-[22px]">
                  {service.title}
                </h3>

                <div className="mt-3 flex items-center gap-2">
                  <ServiceNavButton
                    direction="prev"
                    onClick={() => swiperRef.current?.slidePrev()}
                    label={prevLabel}
                  />
                  <ServiceNavButton
                    direction="next"
                    onClick={() => swiperRef.current?.slideNext()}
                    label={nextLabel}
                  />
                </div>

                <span className="mt-3 h-[2px] w-14 bg-[#F65F06]" aria-hidden />
                <p className="mt-3 text-sm font-semibold text-[#F65F06]">
                  {service.subtitle}
                </p>
                <p className="mt-4 text-[14px] leading-[1.75] text-[#444444] sm:text-[15px] sm:leading-[1.8]">
                  {service.description}
                </p>
                <div className="mt-6 w-full max-w-full">
                  <CallButton
                    className="w-full sm:w-auto"
                    label={callLabel}
                    ariaLabel={callAria}
                  />
                </div>
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>

      <div className="mt-6 flex items-center justify-end gap-2">
        {services.map((service, index) => (
          <button
            key={service.id}
            type="button"
            aria-label={`${service.id}`}
            onClick={() => swiperRef.current?.slideToLoop(index)}
            className={`h-[3px] transition-all duration-300 ${
              index === activeIndex
                ? "w-8 bg-[#F65F06]"
                : "w-4 bg-[#F65F06]/25"
            }`}
          />
        ))}
        <span className="ms-1 text-sm font-semibold text-[#111111]">
          {services[activeIndex]?.id} /{" "}
          {String(services.length).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

export default function ServicesSection() {
  const { t, dir } = useLanguage();
  const services = [...t.services.items];

  return (
    <section id="services" className="w-full overflow-x-hidden bg-white">
      <div className="site-container site-section">
        <DesktopStickyServices
          services={services}
          heading={t.services.heading}
          intro={t.services.intro}
          callLabel={t.services.callNow}
          callAria={t.services.callAria}
          prevLabel={t.services.prev}
          nextLabel={t.services.next}
        />
        <MobileServicesCarousel
          services={services}
          heading={t.services.heading}
          intro={t.services.intro}
          callLabel={t.services.callNow}
          callAria={t.services.callAria}
          prevLabel={t.services.prev}
          nextLabel={t.services.next}
          dir={dir}
        />
      </div>
    </section>
  );
}
