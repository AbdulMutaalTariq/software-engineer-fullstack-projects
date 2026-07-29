"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
import { useLanguage } from "@/context/LanguageContext";

const VIDEOS = [
  "/assets/1.mp4",
  "/assets/2.mp4",
  "/assets/3.mp4",
  "/assets/4.mp4",
  "/assets/5.mp4",
  "/assets/6.mp4",
];

const PREVIEW_LIMIT = 10;

function SliderVideo({ src, index, paused }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    video.muted = true;

    if (paused) {
      video.pause();
      return undefined;
    }

    const playPromise = video.play();
    if (playPromise?.catch) {
      playPromise.catch(() => {});
    }

    function handleTimeUpdate() {
      if (video.currentTime >= PREVIEW_LIMIT) {
        video.currentTime = 0;
        video.play().catch(() => {});
      }
    }

    video.addEventListener("timeupdate", handleTimeUpdate);
    return () => video.removeEventListener("timeupdate", handleTimeUpdate);
  }, [src, paused]);

  return (
    <video
      ref={videoRef}
      src={src}
      className="absolute inset-0 h-full w-full object-cover"
      muted
      playsInline
      autoPlay
      preload="metadata"
      aria-label={`Royal Wing TikTok video ${index + 1}`}
    />
  );
}

function VideoModal({ open, src, onClose }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPadding;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && src ? (
        <motion.div
          key="tiktok-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-3 backdrop-blur-[6px] sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-[max(0.75rem,env(safe-area-inset-top))] end-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors duration-200 hover:bg-white/25 sm:top-4 sm:end-4"
            aria-label="Close video"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>

          <motion.div
            key="tiktok-modal-video"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative mx-auto aspect-[9/16] w-[min(100%,calc(85dvh*9/16))] max-h-[min(85dvh,720px)] overflow-hidden rounded-[16px] bg-black shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={titleId} className="sr-only">
              Royal Wing TikTok video
            </h2>
            <div className="relative h-full w-full">
              <video
                key={src}
                src={src}
                className="absolute inset-0 h-full w-full object-contain bg-black"
                controls
                autoPlay
                playsInline
                preload="auto"
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export default function TikTokVideosSection() {
  const { t } = useLanguage();
  const swiperRef = useRef(null);
  const tapRef = useRef({ x: 0, y: 0, moved: false });
  const [activeSrc, setActiveSrc] = useState(null);

  const closeModal = useCallback(() => setActiveSrc(null), []);

  const goPrev = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    swiperRef.current?.slidePrev();
  }, []);

  const goNext = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    swiperRef.current?.slideNext();
  }, []);

  const openFromTap = useCallback((src) => {
    if (tapRef.current.moved) return;
    setActiveSrc(src);
  }, []);

  const modalOpen = Boolean(activeSrc);

  useEffect(() => {
    const swiper = swiperRef.current;
    if (!swiper) return;

    if (modalOpen) {
      swiper.autoplay?.stop();
      swiper.allowTouchMove = false;
    } else {
      swiper.allowTouchMove = true;
      swiper.autoplay?.start();
    }
  }, [modalOpen]);

  return (
    <section className="w-full bg-white">
      <div className="site-container site-section">
        <h2 className="text-[28px] leading-[1.15] font-extrabold tracking-tight text-[#111111] sm:text-[34px] md:text-[40px]">
          {t.tiktokVideos.heading}
        </h2>
        <div className="relative mt-6">
          <Swiper
            modules={[Autoplay]}
            rewind
            grabCursor
            spaceBetween={16}
            slidesPerView={1.5}
            centeredSlides
            centeredSlidesBounds
            preventClicks={false}
            preventClicksPropagation={false}
            touchStartPreventDefault={false}
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            breakpoints={{
              640: {
                slidesPerView: 2,
                spaceBetween: 18,
                centeredSlides: false,
                centeredSlidesBounds: false,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 20,
                centeredSlides: false,
                centeredSlidesBounds: false,
              },
            }}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            className="overflow-hidden"
          >
            {VIDEOS.map((src, index) => (
              <SwiperSlide key={src} className="!h-auto">
                <button
                  type="button"
                  onPointerDown={(event) => {
                    tapRef.current = {
                      x: event.clientX,
                      y: event.clientY,
                      moved: false,
                    };
                  }}
                  onPointerMove={(event) => {
                    const dx = Math.abs(event.clientX - tapRef.current.x);
                    const dy = Math.abs(event.clientY - tapRef.current.y);
                    if (dx > 10 || dy > 10) tapRef.current.moved = true;
                  }}
                  onPointerUp={() => openFromTap(src)}
                  onClick={(event) => {
                    event.preventDefault();
                    openFromTap(src);
                  }}
                  className="group relative block aspect-[9/16] w-full cursor-pointer overflow-hidden rounded-[16px] bg-transparent transition-transform duration-[350ms] ease-out hover:scale-[1.03]"
                  aria-label={`Play TikTok video ${index + 1}`}
                >
                  <SliderVideo src={src} index={index} paused={modalOpen} />
                  <span
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-70 transition-opacity duration-[350ms] group-hover:opacity-40"
                    aria-hidden
                  />
                </button>
              </SwiperSlide>
            ))}
          </Swiper>

          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous videos"
            className="absolute top-1/2 start-0 z-30 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F65F06]/35 bg-white text-[#F65F06] shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-colors duration-200 hover:bg-[#F65F06] hover:text-white sm:h-12 sm:w-12"
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" strokeWidth={2.25} />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next videos"
            className="absolute top-1/2 end-0 z-30 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F65F06]/35 bg-white text-[#F65F06] shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-colors duration-200 hover:bg-[#F65F06] hover:text-white sm:h-12 sm:w-12"
          >
            <ChevronRight className="h-5 w-5 rtl:rotate-180" strokeWidth={2.25} />
          </button>
        </div>
      </div>

      <VideoModal open={Boolean(activeSrc)} src={activeSrc} onClose={closeModal} />
    </section>
  );
}
