"use client";

import { useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import { ChevronLeft, ChevronRight, ShieldCheck, Star } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import "swiper/css";

const ORANGE = "#F65F06";

const GOOGLE_MAPS_LINK = "https://maps.app.goo.gl/dgQDMUuedZz1eB9B9";

const REVIEWS = [
  {
    name: "Habuak Abk",
    review:
      "I've been to many garages, but Royal Wing stands out. They're professional, affordable, and genuinely care about their customers. My car runs like new, and I'm definitely going back for all future maintenance.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Jerway Nad",
    review:
      "The team at Royal Wing is exceptional! They were upfront about costs, delivered on time, and kept me updated throughout the process. I couldn't be happier with the results.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "Visited this shop to add a sporty spoiler to my Honda Accord 2010 and was done amazingly. Highly recommended.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "Very affordable body kit and spoiler. Accommodating staff and good quality service.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "I've installed car body kit for nissan sentra. Its looks awesome!😍 price is very reasonable & very friendly team there❤️❤️❤️",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "Outstanding job from workshop. Thank you workshop team highly recommended to visit on this shop.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review: "Very good price. Easy to negotiate.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "I was searching a spoiler for my swifty and fate leads me to Mehaak (Royal Wing) where I've met Ovi. He gave me all the options to make sure you are happy of what you are getting. They are very accommodating, professional and knows what they are doing. I went home driving my swifty happy and satisfied ☺️.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "Received the product i bought 2 days ago and it was perfect as for my car and staff very accommodating and very helpful for any suggestions. I would recommend mehaak for any car accessories.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "Really I faced a fantastic experience with Mehask car accessories. I personally recommend to everyone, because it's fully trustable and reliable platform and services.",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
  {
    name: "Google Customer",
    review:
      "I will reccomend this to my family n friends. The service was amazing  all staff is nice and very accommodating. The quality of work is 100 percent good. Thank you RWA auto",
    rating: 5,
    source: "Google Maps",
    googleLink: GOOGLE_MAPS_LINK,
  },
];

export default function TestimonialsSection() {
  const { t, dir } = useLanguage();
  const swiperRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section className="w-full overflow-hidden bg-white">
      <div className="site-container site-section">
        <div className="mx-auto flex max-w-[760px] flex-col items-center px-1 text-center">
          <h2 className="text-[28px] leading-[1.15] font-extrabold tracking-tight text-black sm:text-[34px] md:text-[40px]">
            {t.testimonials.heading}
          </h2>

          <p className="mt-5 text-[15px] leading-[1.75] text-[#5A7691] sm:text-base sm:leading-[1.8] md:text-lg lg:text-xl">
            {t.testimonials.intro}
          </p>
        </div>

        <div className="mt-10 overflow-hidden md:mt-12">
          <Swiper
            key={dir}
            dir={dir}
            modules={[Navigation]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => {
              const index = swiper.realIndex;
              queueMicrotask(() => setActiveIndex(index));
            }}
            loop
            grabCursor
            spaceBetween={16}
            slidesPerView={1.08}
            breakpoints={{
              375: { slidesPerView: 1.1, spaceBetween: 16 },
              640: { slidesPerView: 1.15, spaceBetween: 20 },
              768: { slidesPerView: 2, spaceBetween: 24 },
              1024: { slidesPerView: 3.5, spaceBetween: 24 },
            }}
            className="!overflow-visible"
          >
            {REVIEWS.map((item, index) => {
              const isActive = activeIndex === index;

              return (
                <SwiperSlide key={`${item.name}-${index}`} className="!h-auto">
                  <a
                    href={item.googleLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-full"
                  >
                    <article
                      className={`group relative flex min-h-[280px] flex-col bg-white px-4 py-4 transition-all duration-300 ease-in-out hover:-translate-y-1.5 sm:h-[300px] sm:px-6 sm:py-5 ${
                        isActive
                          ? "border-[1.5px] shadow-[0_14px_30px_rgba(0,0,0,0.08)]"
                          : "border border-[#E7ECF2] shadow-[0_10px_25px_rgba(0,0,0,0.05)] hover:shadow-[0_14px_30px_rgba(0,0,0,0.08)]"
                      }`}
                      style={isActive ? { borderColor: ORANGE } : undefined}
                    >
                      <span
                        className="absolute top-3 end-4 text-[40px] leading-none font-bold text-[#FFE0C2]/80"
                        aria-hidden
                      >
                        ”
                      </span>

                      <div className="flex flex-1 flex-col items-center text-center">
                        <div className="flex items-center justify-center gap-0.5">
                          {[...Array(item.rating)].map((_, i) => (
                            <Star
                              key={i}
                              className="h-4 w-4"
                              style={{ fill: ORANGE, color: ORANGE }}
                              aria-hidden
                            />
                          ))}
                        </div>

                        <p className="mt-2.5 line-clamp-5 text-center text-base leading-[1.8] text-[#5E7690] italic">
                          &ldquo;{item.review}&rdquo;
                        </p>

                        <span className="mt-3 text-sm font-semibold text-[#F65F06] transition-colors duration-300 group-hover:text-[#E83E01]">
                          {t.testimonials.readMore}
                        </span>
                      </div>

                      <div className="mt-auto flex items-center justify-between border-t border-[#E7ECF2] pt-3.5">
                        <span
                          className="inline-flex items-center gap-1.5 text-sm font-semibold"
                          style={{ color: ORANGE }}
                        >
                          <ShieldCheck
                            className="h-4 w-4"
                            strokeWidth={2.25}
                            aria-hidden
                          />
                          {t.testimonials.verified}
                        </span>
                        <span className="text-sm text-[#70849A]">
                          {item.source}
                        </span>
                      </div>
                    </article>
                  </a>
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>

        <div className="mt-10 flex justify-center md:mt-12">
          <div className="flex h-11 w-fit max-w-full items-center gap-2 rounded-full border border-[#F65F06] bg-white px-4 shadow-[0_10px_25px_rgba(0,0,0,0.08)] transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(0,0,0,0.12)] sm:gap-3 sm:px-[22px]">
            <button
              type="button"
              aria-label={t.testimonials.prev}
              onClick={() => swiperRef.current?.slidePrev()}
              className="inline-flex items-center justify-center text-black transition-opacity duration-200 hover:opacity-60"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={2.25} />
            </button>

            <span className="text-[13px] font-medium whitespace-nowrap text-[#5D738B] sm:text-[15px]">
              {t.testimonials.swipeHint}
            </span>

            <button
              type="button"
              aria-label={t.testimonials.next}
              onClick={() => swiperRef.current?.slideNext()}
              className="inline-flex items-center gap-1.5 text-black transition-opacity duration-200 hover:opacity-60"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" strokeWidth={2.5} />
              <span className="h-[7px] w-[7px] rounded-full bg-[#F65F06]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
