"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";

const VIDEOS = [
  "/assets/1.mp4",
  "/assets/2.mp4",
  "/assets/3.mp4",
  "/assets/4.mp4",
  "/assets/5.mp4",
  "/assets/6.mp4",
];

const PREVIEW_LIMIT = 10;
const SLIDE_MS = 10000;
const INSTALLMENT_TITLE_VIDEOS = new Set([
  "/assets/3.mp4",
  "/assets/4.mp4",
  "/assets/6.mp4",
]);

function BannerPreviewVideo({ src, active }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;

    if (!active) {
      video.pause();
      return;
    }

    video.currentTime = 0;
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
  }, [src, active]);

  return (
    <video
      ref={videoRef}
      src={src}
      className="absolute inset-0 h-full w-full object-cover"
      muted
      playsInline
      autoPlay={active}
      preload="metadata"
      aria-hidden
    />
  );
}

function BannerVideoModal({ open, src, onClose }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && src ? (
        <motion.div
          key="banner-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[6px] sm:p-6"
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
            className="absolute top-4 end-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-200 hover:bg-white/20"
            aria-label="Close video"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>

          <motion.div
            key="banner-modal-video"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative w-full max-w-[920px] overflow-hidden rounded-none bg-black"
          >
            <h2 id={titleId} className="sr-only">
              Royal Wing TikTok video
            </h2>
            <div className="relative aspect-video w-full">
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

export default function TikTokVideoBannerShowcase() {
  const swiperRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [modalSrc, setModalSrc] = useState(null);
  const closeModal = useCallback(() => setModalSrc(null), []);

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

  return (
    <section className="w-full bg-black">
      <div className="relative h-[48vh] min-h-[280px] max-h-[420px] w-full sm:h-[62vh] sm:max-h-[520px] md:h-[100dvh] md:min-h-[100svh] md:max-h-none">
        <Swiper
          modules={[Autoplay]}
          loop
          loopAdditionalSlides={2}
          speed={700}
          effect="slide"
          slidesPerView={1}
          spaceBetween={0}
          autoplay={{
            delay: SLIDE_MS,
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
          className="h-full w-full"
        >
          {VIDEOS.map((src, index) => (
            <SwiperSlide key={src} className="h-full">
              <button
                type="button"
                onClick={() => setModalSrc(src)}
                className="group relative block h-full w-full cursor-pointer overflow-hidden rounded-none"
                aria-label={`Play TikTok video ${index + 1}`}
              >
                <div className="relative h-full w-full overflow-hidden">
                  <BannerPreviewVideo
                    src={src}
                    active={index === activeIndex}
                  />

                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/25 to-black/15"
                    aria-hidden
                  />

                  {INSTALLMENT_TITLE_VIDEOS.has(src) ? (
                    <div className="pointer-events-none absolute top-5 start-5 z-30 sm:top-7 sm:start-7 md:top-10 md:start-10">
                      <p className="max-w-[min(88vw,420px)] rounded-lg border border-white/20 bg-black/70 px-4 py-2.5 text-[20px] leading-tight font-extrabold uppercase tracking-[0.05em] text-white shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-[6px] sm:px-5 sm:py-3 sm:text-[24px] md:text-[30px]">
                        Car ON INSTALLMENT
                      </p>
                    </div>
                  ) : null}

                  <div className="absolute inset-0 z-10 flex items-center justify-center">
                    <span
                      className="inline-flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-[#F65F06] bg-white/18 text-white backdrop-blur-[10px] transition-all duration-[350ms] ease-out group-hover:scale-[1.08] group-hover:shadow-[0_0_28px_rgba(246,95,6,0.45)] sm:h-[84px] sm:w-[84px] md:h-[92px] md:w-[92px]"
                      aria-hidden
                    >
                      <Play
                        className="ms-1 h-7 w-7 fill-white text-white sm:h-8 sm:w-8"
                        strokeWidth={1.5}
                      />
                    </span>
                  </div>
                </div>
              </button>
            </SwiperSlide>
          ))}
        </Swiper>

        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous video"
          className="pointer-events-auto absolute top-1/2 start-3 z-50 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F65F06]/35 bg-white text-[#F65F06] shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-colors duration-200 hover:bg-[#F65F06] hover:text-white sm:start-5 sm:h-12 sm:w-12 md:start-8"
        >
          <ChevronLeft className="h-5 w-5 rtl:rotate-180" strokeWidth={2.25} />
        </button>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next video"
          className="pointer-events-auto absolute top-1/2 end-3 z-50 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F65F06]/35 bg-white text-[#F65F06] shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-colors duration-200 hover:bg-[#F65F06] hover:text-white sm:end-5 sm:h-12 sm:w-12 md:end-8"
        >
          <ChevronRight className="h-5 w-5 rtl:rotate-180" strokeWidth={2.25} />
        </button>
      </div>

      <BannerVideoModal
        open={Boolean(modalSrc)}
        src={modalSrc}
        onClose={closeModal}
      />
    </section>
  );
}
