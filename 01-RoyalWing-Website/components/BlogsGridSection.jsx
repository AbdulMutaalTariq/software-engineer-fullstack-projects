"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

const ACCENT = "#F65F06";

const BLOG_CARDS = [
  {
    id: 1,
    image: "/assets/blog1.png",
    category: "GENERAL REPAIR",
    title:
      "GENERAL CAR REPAIR IN DUBAI – TRUSTED SERVICE AT ROYAL WING AUTO GARAGE",
    date: "May 13, 2024",
    author: "Royal Wing",
  },
  {
    id: 2,
    image: "/assets/blog2.png",
    category: "AC REPAIR",
    title:
      "CAR AC REPAIR IN DUBAI – STAY COOL WITH ROYAL WING AUTO GARAGE",
    date: "May 8, 2024",
    author: "Royal Wing",
  },
  {
    id: 3,
    image: "/assets/blog3.png",
    category: "OIL CHANGE",
    title:
      "OIL CHANGE SERVICE IN DUBAI – KEEP YOUR ENGINE HEALTHY WITH ROYAL WING AUTO GARAGE",
    date: "May 3, 2024",
    author: "Royal Wing",
  },
  {
    id: 4,
    image: "/assets/blog4.png",
    category: "AUTO REPAIR TIPS",
    title:
      "TOP CAR REPAIR SERVICES IN DUBAI – WHY ROYAL WING AUTO GARAGE STANDS OUT",
    date: "May 1, 2024",
    author: "Royal Wing",
  },
  {
    id: 5,
    image: "/assets/blog5.png",
    category: "AUTO REPAIR TIPS",
    title: "PREVENTIVE CAR MAINTENANCE IN DUBAI | ROYAL WING GARAGE",
    date: "April 29, 2024",
    author: "Royal Wing",
  },
  {
    id: 6,
    image: "/assets/blog6.jpg",
    category: "UNCATEGORIZED",
    title:
      "ROYAL WING AUTO GARAGE DUBAI | EXPERT CAR REPAIRS & SERVICE",
    date: "March 27, 2024",
    author: "Royal Wing",
  },
  {
    id: 7,
    image: "/assets/blog7.png",
    category: "AUTO REPAIR TIPS",
    title:
      "TOP 5 SIGNS YOUR CAR NEEDS IMMEDIATE REPAIR – A GUIDE BY ROYAL WING AUTO GARAGE",
    date: "March 23, 2024",
    author: "Royal Wing",
  },
  {
    id: 8,
    image: "/assets/blog8.png",
    category: "AUTO REPAIR TIPS",
    title:
      "WHY CHOOSE ROYAL WING AUTO GARAGE FOR YOUR CAR AND TRUCK REPAIRS IN DUBAI",
    date: "March 10, 2024",
    author: "Royal Wing",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function BlogsGridSection() {
  return (
    <section className="w-full bg-white">
      <div className="mx-auto w-[1400px] max-w-full px-4 pt-20 pb-[100px] sm:px-6 md:px-8 lg:px-10">
        {/* Header */}
        <div className="mx-auto flex max-w-[700px] flex-col items-center text-center">
          <p
            className="text-[13px] font-semibold tracking-[0.14em] uppercase"
            style={{ color: ACCENT }}
          >
            OUR BLOG
          </p>
          <h1 className="mt-4 text-[32px] leading-[1.15] font-extrabold tracking-tight text-[#171717] sm:text-[40px] md:text-[48px]">
            Latest Automotive Insights
          </h1>
          <p className="mt-5 text-[15px] leading-[1.75] text-[#666666] sm:text-base">
            Stay updated with expert vehicle maintenance tips, repair guides,
            service advice and automotive news from Royal Wing.
          </p>
        </div>

        {/* Grid */}
        <motion.div
          className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
        >
          {BLOG_CARDS.map((card) => (
            <motion.article
              key={card.id}
              variants={cardVariants}
              className="group flex h-full flex-col overflow-hidden border border-[#ECECEC] bg-white transition-all duration-[350ms] ease-out hover:-translate-y-[10px] hover:shadow-[0_18px_40px_rgba(0,0,0,0.1)]"
            >
              <div className="relative h-[230px] w-full overflow-hidden bg-[#F5F5F5]">
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.08]"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                />
                <span
                  className="absolute top-3 end-3 z-10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.08em] text-white uppercase"
                  style={{ backgroundColor: ACCENT }}
                >
                  {card.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-[22px]">
                <h2 className="line-clamp-2 text-[22px] leading-snug font-bold text-[#111111] transition-colors duration-300 group-hover:text-[#F65F06]">
                  {card.title}
                </h2>

                <div className="mt-3 flex items-center gap-2 text-[13px] text-[#8A8A8A]">
                  <Calendar
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={2}
                    aria-hidden
                  />
                  <span>{card.date}</span>
                  <span aria-hidden>•</span>
                  <span>{card.author}</span>
                </div>

                <div className="mt-auto pt-6">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold tracking-[0.06em] text-[#F65F06] uppercase transition-colors duration-300 group-hover:text-[#E83E01]">
                    READ MORE
                    <span
                      aria-hidden
                      className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>

        {/* Pagination UI only */}
        <nav
          className="mt-14 flex flex-wrap items-center justify-center gap-2"
          aria-label="Blog pagination"
        >
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-1 border border-[#ECECEC] bg-white px-4 text-[13px] font-semibold text-[#171717] transition-colors duration-200 hover:border-[#F65F06] hover:text-[#F65F06]"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            Previous
          </button>

          <button
            type="button"
            aria-current="page"
            className="inline-flex h-10 w-10 items-center justify-center text-[13px] font-bold text-white"
            style={{ backgroundColor: ACCENT }}
          >
            1
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center border border-[#ECECEC] bg-white text-[13px] font-semibold text-[#171717] transition-colors duration-200 hover:border-[#F65F06] hover:text-[#F65F06]"
          >
            2
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center border border-[#ECECEC] bg-white text-[13px] font-semibold text-[#171717] transition-colors duration-200 hover:border-[#F65F06] hover:text-[#F65F06]"
          >
            3
          </button>

          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-1 border border-[#ECECEC] bg-white px-4 text-[13px] font-semibold text-[#171717] transition-colors duration-200 hover:border-[#F65F06] hover:text-[#F65F06]"
          >
            Next
            <ChevronRight className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          </button>
        </nav>
      </div>
    </section>
  );
}
