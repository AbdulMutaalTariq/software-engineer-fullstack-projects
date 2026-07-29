"use client";

import Image from "next/image";
import { useState } from "react";
import { Calendar, Phone } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { useLanguage } from "@/context/LanguageContext";
import ConsultationModal from "./ConsultationModal";
import "swiper/css";

const CATEGORY_META = [
  {
    key: "german",
    bgClass:
      "bg-[linear-gradient(160deg,#1a1a1a_0%,#8B1538_45%,#C9A227_100%)]",
    car: "/assets/brand-german-studio.png",
    brands: [
      { name: "BMW", src: "/assets/brands/bmw.svg" },
      { name: "Audi", src: "/assets/brands/audi.svg" },
      { name: "Porsche", src: "/assets/brands/porsche.png" },
    ],
  },
  {
    key: "american",
    bgClass:
      "bg-[linear-gradient(160deg,#0B1F4A_0%,#B22234_50%,#FFFFFF_100%)]",
    car: "/assets/brand-american-studio.png",
    brands: [{ name: "Ford", src: "/assets/brands/ford.svg", logoMax: 44 }],
  },
  {
    key: "british",
    bgClass:
      "bg-[linear-gradient(160deg,#012169_0%,#C8102E_50%,#FFFFFF_100%)]",
    car: "/assets/brand-british-studio.png",
    brands: [
      { name: "Bentley", src: "/assets/brands/bentley.png", logoMax: 52 },
      {
        name: "Aston Martin",
        src: "/assets/brands/aston-martin.png",
        logoMax: 52,
      },
      { name: "McLaren", src: "/assets/brands/mclaren.png", logoMax: 52 },
    ],
  },
  {
    key: "italian",
    bgClass:
      "bg-[linear-gradient(160deg,#009246_0%,#F1F1F1_48%,#CE2B37_100%)]",
    car: "/assets/brand-italian-studio.png",
    brands: [
      { name: "Ferrari", src: "/assets/brands/ferrari.png" },
      { name: "Lamborghini", src: "/assets/brands/lamborghini.png" },
    ],
  },
];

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

function BrandCategoryCard({
  category,
  bookLabel,
  callNowLabel,
  whatsappLabel,
  callAria,
  whatsappPrefix,
  onBook,
}) {
  const rowBtnClass =
    "group/btn inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 bg-white px-2 text-[9px] font-bold tracking-[0.2px] text-[#111111] uppercase transition-colors duration-300 hover:bg-[#F65F06] hover:text-white sm:h-12 sm:gap-2 sm:px-3 sm:text-[10px] md:text-[11px]";

  return (
    <article className="group relative flex min-h-[420px] flex-col overflow-hidden border border-[#E5E7EB] shadow-[0_10px_30px_rgba(0,0,0,0.08)] transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_18px_40px_rgba(0,0,0,0.14)] sm:min-h-[460px] md:min-h-[500px] lg:min-h-[520px]">
      <div className={`absolute inset-0 ${category.bgClass}`} aria-hidden />

      <div
        className="absolute inset-0 bg-black/20 transition-colors duration-300 group-hover:bg-black/30"
        aria-hidden
      />

      {/* Header — logos never overlap car (separate flow block) */}
      <div className="relative z-10 shrink-0 px-5 pt-5 pb-4 sm:pb-5 md:px-6 md:pt-6 md:pb-6">
        <h3 className="text-[22px] leading-tight font-bold tracking-[1px] text-white uppercase md:text-[24px]">
          {category.title}
        </h3>

        {category.brands.length > 0 && (
          <div className="mt-3 flex items-center justify-start gap-2">
            {category.brands.map((brand) => {
              const logoSizeClass =
                brand.logoMax === 52
                  ? "max-h-[52px] max-w-[52px]"
                  : brand.logoMax === 44
                    ? "max-h-11 max-w-11"
                    : "max-h-10 max-w-10";

              return (
                <div
                  key={brand.name}
                  className="group/logo flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden bg-white/95"
                  title={brand.name}
                >
                  <Image
                    src={brand.src}
                    alt={brand.name}
                    width={40}
                    height={40}
                    quality={100}
                    className={`${logoSizeClass} object-contain object-center transition-transform duration-300 ease-out group-hover/logo:scale-110`}
                    sizes="56px"
                    unoptimized={brand.src.endsWith(".svg")}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Car — full width, clear gap from logos above and buttons below */}
      <div className="relative z-10 mx-0 min-h-[200px] w-full flex-1 sm:min-h-[230px] md:min-h-[260px]">
        <Image
          src={category.car}
          alt=""
          fill
          quality={95}
          className="object-cover object-center brightness-110 contrast-105"
          sizes="(max-width: 768px) 90vw, (max-width: 1024px) 45vw, 50vw"
        />
      </div>

      <div className="relative z-20 mt-auto flex shrink-0 flex-col gap-1.5 border-t border-white/10 bg-black/50 p-3 backdrop-blur-[2px] sm:gap-2 sm:p-4 md:p-5">
        {/* Mobile: Call + WhatsApp row, Book below. Desktop (lg): all 3 in one row */}
        <div className="flex items-stretch gap-1.5 sm:gap-2">
          <a
            href="tel:+971551807757"
            className={rowBtnClass}
            aria-label={callAria}
          >
            <Phone
              className="h-4 w-4 shrink-0 text-[#E53935] transition-colors duration-300 group-hover/btn:text-white sm:h-5 sm:w-5"
              strokeWidth={2.25}
              aria-hidden
            />
            <span>{callNowLabel}</span>
          </a>
          <a
            href="https://wa.me/971551807757"
            target="_blank"
            rel="noopener noreferrer"
            className={rowBtnClass}
            aria-label={`${whatsappPrefix} ${category.title}`}
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366] transition-colors duration-300 group-hover/btn:text-white sm:h-5 sm:w-5" />
            <span>{whatsappLabel}</span>
          </a>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onBook();
            }}
            className="hidden h-11 min-w-0 flex-1 items-center justify-center gap-1.5 bg-[#F65F06] px-2 text-[9px] font-bold tracking-[0.2px] text-white uppercase transition-colors duration-300 hover:bg-[#E83E01] sm:h-12 sm:gap-2 sm:px-3 sm:text-[10px] md:text-[11px] lg:inline-flex"
          >
            <Calendar className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={2.25} aria-hidden />
            <span>{bookLabel}</span>
          </button>
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onBook();
          }}
          className="inline-flex h-11 w-full items-center justify-center gap-2 bg-[#F65F06] px-2 text-[9px] font-bold tracking-[0.2px] text-white uppercase transition-colors duration-300 hover:bg-[#E83E01] sm:h-12 sm:px-3 sm:text-[10px] md:text-[11px] lg:hidden"
        >
          <Calendar className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={2.25} aria-hidden />
          <span>{bookLabel}</span>
        </button>
      </div>
    </article>
  );
}

export default function BrandsSection() {
  const { t, dir } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("");

  const categories = CATEGORY_META.map((meta) => ({
    ...meta,
    title: t.brands[meta.key],
  }));

  function openConsultation(categoryTitle) {
    setActiveCategory(categoryTitle);
    setModalOpen(true);
  }

  const cardProps = {
    bookLabel: t.brands.bookConsultation,
    callNowLabel: t.brands.callNow,
    whatsappLabel: t.brands.whatsapp,
    callAria: t.brands.callAria,
    whatsappPrefix: t.brands.whatsappAbout,
  };

  return (
    <section className="w-full overflow-x-hidden bg-white">
      <div className="site-container site-section">
        <div className="hidden gap-6 lg:grid lg:grid-cols-2">
          {categories.map((category) => (
            <BrandCategoryCard
              key={category.key}
              category={category}
              {...cardProps}
              onBook={() => openConsultation(category.title)}
            />
          ))}
        </div>

        <div className="lg:hidden [&_.swiper-wrapper]:!items-stretch">
          <Swiper
            key={dir}
            dir={dir}
            grabCursor
            spaceBetween={16}
            slidesPerView={1.15}
            slidesPerGroup={1}
            breakpoints={{
              640: { slidesPerView: 1.2, spaceBetween: 18 },
              768: { slidesPerView: 2, spaceBetween: 20 },
            }}
            className="!overflow-visible [&_.swiper-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
            }}
          >
            {categories.map((category) => (
              <SwiperSlide key={category.key} className="!h-auto">
                <BrandCategoryCard
                  category={category}
                  {...cardProps}
                  onBook={() => openConsultation(category.title)}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>

      <ConsultationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categoryTitle={activeCategory}
      />
    </section>
  );
}
