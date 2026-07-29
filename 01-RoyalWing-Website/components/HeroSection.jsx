"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Phone, Volume2, VolumeX } from "lucide-react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";

const SPRING = { stiffness: 280, damping: 20, mass: 0.35 };
const EASE_SMOOTH = [0.22, 1, 0.36, 1];
const SLIDE_COUNT = 2;
const HERO_SLIDE_DURATION = 5000;
const HERO_VIDEO = "/assets/7.mp4";

function HeroVideoSlide({ active, onEnded, onDurationChange }) {
  const videoRef = useRef(null);
  const [audioOn, setAudioOn] = useState(false);

  if (!active && audioOn) {
    setAudioOn(false);
  }

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    function handleLoadedMetadata() {
      if (video.duration && Number.isFinite(video.duration)) {
        onDurationChange?.(Math.round(video.duration * 1000));
      }
    }

    function handleEnded() {
      onEnded?.();
    }

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("ended", handleEnded);
    if (video.readyState >= 1) handleLoadedMetadata();

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("ended", handleEnded);
    };
  }, [onEnded, onDurationChange]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!active) {
      video.pause();
      return;
    }

    video.muted = true;
    video.currentTime = 0;
    const playPromise = video.play();
    if (playPromise?.catch) {
      playPromise.catch(() => {});
    }
  }, [active]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !active) return;
    video.muted = !audioOn;
    if (audioOn) {
      video.play().catch(() => {});
    }
  }, [audioOn, active]);

  return (
    <div className="relative h-full min-h-[48vh] w-full bg-black sm:min-h-[62vh] md:min-h-screen">
      <video
        ref={videoRef}
        src={HERO_VIDEO}
        className="absolute inset-0 h-full w-full object-cover"
        muted
        playsInline
        autoPlay={active}
        preload="metadata"
        aria-label="Royal Wing video banner"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-black/10"
        aria-hidden
      />
      <button
        type="button"
        onClick={() => setAudioOn((on) => !on)}
        aria-label={audioOn ? "Mute video" : "Unmute video"}
        aria-pressed={audioOn}
        className="absolute bottom-4 end-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-black/45 text-white backdrop-blur-[6px] transition-colors duration-200 hover:border-[#F65F06] hover:bg-[#F65F06] sm:bottom-6 sm:end-6 sm:h-12 sm:w-12"
      >
        {audioOn ? (
          <Volume2 className="h-5 w-5" strokeWidth={2.25} />
        ) : (
          <VolumeX className="h-5 w-5" strokeWidth={2.25} />
        )}
      </button>
    </div>
  );
}

function HeroVerticalNav({ progressKey, durationMs, onPrev, onNext }) {
  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Previous slide"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#F65F06]/35 bg-white text-[#F65F06] shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-colors duration-200 hover:bg-[#F65F06] hover:text-white sm:h-11 sm:w-11"
      >
        <ChevronUp className="h-5 w-5" strokeWidth={2.25} />
      </button>

      <div
        className="relative h-14 w-[3px] overflow-hidden rounded-full bg-[#F65F06]/20 sm:h-16"
        aria-hidden
      >
        <motion.div
          key={progressKey}
          className="absolute top-0 start-0 w-full rounded-full bg-[#F65F06]"
          initial={{ height: "0%" }}
          animate={{ height: "100%" }}
          transition={{ duration: durationMs / 1000, ease: "linear" }}
        />
      </div>

      <button
        type="button"
        onClick={onNext}
        aria-label="Next slide"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#F65F06]/35 bg-white text-[#F65F06] shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-colors duration-200 hover:bg-[#F65F06] hover:text-white sm:h-11 sm:w-11"
      >
        <ChevronDown className="h-5 w-5" strokeWidth={2.25} />
      </button>
    </div>
  );
}

export default function HeroSection() {
  const { t } = useLanguage();
  const sectionRef = useRef(null);
  const carRef = useRef(null);
  const blinkRan = useRef(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [progressKey, setProgressKey] = useState(0);
  const [videoDurationMs, setVideoDurationMs] = useState(18000);
  const [hoverLights, setHoverLights] = useState(false);
  const [entranceLights, setEntranceLights] = useState(false);

  const lightsOn = entranceLights || hoverLights;
  const isHeroSlide = activeSlide === 0;

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, SPRING);
  const springY = useSpring(mouseY, SPRING);

  const rotateY = useTransform(springX, [-0.5, 0.5], [-12, 12]);
  const rotateX = useTransform(springY, [-0.5, 0.5], [8, -8]);
  const moveX = useTransform(springX, [-0.5, 0.5], [-6, 6]);
  const moveY = useTransform(springY, [-0.5, 0.5], [-5, 5]);

  const goToSlide = useCallback((index) => {
    setActiveSlide((index + SLIDE_COUNT) % SLIDE_COUNT);
    setProgressKey((key) => key + 1);
  }, []);

  const goNext = useCallback(() => {
    goToSlide(activeSlide + 1);
  }, [activeSlide, goToSlide]);

  const goPrev = useCallback(() => {
    goToSlide(activeSlide - 1);
  }, [activeSlide, goToSlide]);

  const handleVideoEnded = useCallback(() => {
    goToSlide(0);
  }, [goToSlide]);

  const handleVideoDuration = useCallback((ms) => {
    setVideoDurationMs(ms);
  }, []);

  const slideDurationMs =
    activeSlide === 0 ? HERO_SLIDE_DURATION : videoDurationMs;

  function handleMouseMove(event) {
    if (!isHeroSlide) return;
    const target = carRef.current ?? sectionRef.current;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(Math.max(-0.5, Math.min(0.5, x)));
    mouseY.set(Math.max(-0.5, Math.min(0.5, y)));
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
    setHoverLights(false);
  }

  useEffect(() => {
    if (activeSlide !== 0) return undefined;

    const timer = window.setTimeout(() => {
      goToSlide(1);
    }, HERO_SLIDE_DURATION);

    return () => window.clearTimeout(timer);
  }, [activeSlide, progressKey, goToSlide]);

  useEffect(() => {
    if (!isHeroSlide || blinkRan.current) return undefined;
    blinkRan.current = true;

    let cancelled = false;
    const timers = [];

    function wait(ms) {
      return new Promise((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });
    }

    async function blinkTwice() {
      await wait(1630);
      if (cancelled) return;

      setEntranceLights(true);
      await wait(240);
      if (cancelled) return;
      setEntranceLights(false);
      await wait(200);
      if (cancelled) return;

      setEntranceLights(true);
      await wait(240);
      if (cancelled) return;
      setEntranceLights(false);
    }

    blinkTwice();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isHeroSlide]);

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full overflow-hidden bg-white"
    >
      <div className="relative w-full overflow-hidden md:min-h-screen">
        <motion.div
          className="flex w-[200%]"
          animate={{ x: activeSlide === 0 ? "0%" : "-50%" }}
          transition={{ duration: 0.75, ease: EASE_SMOOTH }}
        >
          {/* Slide 1 — original hero (unchanged animations) */}
          <div className="relative flex w-1/2 shrink-0 min-h-0 items-start md:min-h-screen md:items-center">
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <div className="absolute top-[18%] end-[-5%] h-[70%] w-[65%] bg-[radial-gradient(ellipse_at_center,rgba(142,142,142,0.14)_0%,rgba(142,142,142,0.05)_35%,transparent_70%)] blur-[2px] md:end-[-2%] md:w-[55%] lg:w-[50%]" />
              <div className="absolute top-[28%] end-[8%] h-[45%] w-[40%] bg-[radial-gradient(ellipse_at_center,rgba(246,95,6,0.045)_0%,transparent_65%)] md:end-[10%] md:w-[35%]" />
            </div>

            <div className="relative z-10 site-container flex w-full flex-col items-center justify-start py-8 pe-2 sm:py-10 md:flex-row md:items-center md:justify-center md:gap-3 md:py-0 lg:gap-4">
              <div className="flex w-full flex-col items-start justify-center text-start md:w-[48%] lg:w-[46%]">
                <motion.h1
                  className="text-[30px] leading-[1.2] font-black tracking-[-0.02em] text-[#111111] sm:text-[36px] sm:leading-[1.18] md:text-[48px] md:leading-[1.14] lg:text-[58px] lg:leading-[1.12] xl:text-[64px] xl:leading-[1.1]"
                  initial={{ opacity: 0, x: -56 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.8,
                    delay: 0.2,
                    ease: EASE_SMOOTH,
                  }}
                >
                  {t.hero.titleLine1}
                  <br />
                  {t.hero.titleLine2}
                </motion.h1>

                <motion.p
                  className="mt-5 max-w-[560px] text-[15px] leading-[1.75] text-[#111111] sm:mt-6 sm:text-base md:mt-7 md:text-lg md:leading-[1.8] lg:text-[20px]"
                  initial={{ opacity: 0, x: -44 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.8,
                    delay: 0.42,
                    ease: EASE_SMOOTH,
                  }}
                >
                  {t.hero.description}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, x: -36 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.8,
                    delay: 0.64,
                    ease: EASE_SMOOTH,
                  }}
                  className="self-start"
                >
                  <PremiumButton
                    href="https://wa.me/971551807757"
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="hero"
                    icon={Phone}
                    offsetClassName="bg-[#8F8F8F]"
                    wrapperClassName="mt-7 self-start md:mt-10"
                    className="h-[52px] px-6 text-sm font-bold tracking-[1px] uppercase sm:h-[56px] sm:px-7 md:h-[60px] md:px-8"
                    ariaLabel={t.hero.contactAria}
                  >
                    {t.hero.cta}
                  </PremiumButton>
                </motion.div>
              </div>

              <div className="relative mt-6 flex w-full items-center justify-center gap-2 sm:mt-8 md:mt-0 md:w-[52%] md:justify-end lg:w-[54%]">
                <motion.div
                  initial={{ opacity: 0, x: 72, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{
                    duration: 1,
                    delay: 0.45,
                    ease: "easeOut",
                  }}
                  className="relative flex min-w-0 flex-1 items-center justify-center"
                >
                  <motion.div
                    animate={{
                      y: [0, -12, 0],
                      scale: [1, 1.015, 1],
                    }}
                    transition={{
                      duration: 5.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: 1.45,
                    }}
                    className="relative w-full max-w-[360px] sm:max-w-[440px] md:max-w-[92%] lg:max-w-none lg:w-[118%] lg:translate-x-4 xl:translate-x-8"
                  >
                    <motion.div
                      ref={carRef}
                      className="relative will-change-transform"
                      style={{
                        rotateX,
                        rotateY,
                        x: moveX,
                        y: moveY,
                        transformPerspective: 1100,
                        transformStyle: "preserve-3d",
                      }}
                      onMouseEnter={() => setHoverLights(true)}
                      onMouseLeave={() => setHoverLights(false)}
                    >
                      <div className="relative aspect-[16/10] w-full">
                        <div
                          className="pointer-events-none absolute bottom-[2%] left-1/2 z-0 h-[14%] w-[72%] -translate-x-1/2 rounded-[100%] bg-[#6E6E6E]/18 blur-[18px] sm:blur-[22px] md:bottom-[1%] md:h-[12%] md:w-[68%] md:blur-[28px]"
                          aria-hidden
                        />

                        <Image
                          src="/assets/car-hero-nardo-v2.webp"
                          alt={t.hero.imageAlt}
                          fill
                          priority
                          quality={95}
                          className="object-contain object-center"
                          sizes="(max-width: 768px) 100vw, 60vw"
                        />

                        <div
                          className={`pointer-events-none absolute top-[49%] left-[28%] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[3px] transition-opacity duration-200 ease-out md:h-4 md:w-4 ${
                            lightsOn ? "opacity-100" : "opacity-0"
                          }`}
                          aria-hidden
                        />
                        <div
                          className={`pointer-events-none absolute top-[49%] left-[28%] h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[14px] transition-opacity duration-200 ease-out md:h-12 md:w-12 ${
                            lightsOn ? "opacity-95" : "opacity-0"
                          }`}
                          aria-hidden
                        />
                        <div
                          className={`pointer-events-none absolute top-[49%] left-[28%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[45px] transition-opacity duration-200 ease-out md:h-28 md:w-28 ${
                            lightsOn ? "opacity-70" : "opacity-0"
                          }`}
                          aria-hidden
                        />

                        <div
                          className={`pointer-events-none absolute top-[49%] left-[72%] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[3px] transition-opacity duration-200 ease-out md:h-4 md:w-4 ${
                            lightsOn ? "opacity-100" : "opacity-0"
                          }`}
                          aria-hidden
                        />
                        <div
                          className={`pointer-events-none absolute top-[49%] left-[72%] h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[14px] transition-opacity duration-200 ease-out md:h-12 md:w-12 ${
                            lightsOn ? "opacity-95" : "opacity-0"
                          }`}
                          aria-hidden
                        />
                        <div
                          className={`pointer-events-none absolute top-[49%] left-[72%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[45px] transition-opacity duration-200 ease-out md:h-28 md:w-28 ${
                            lightsOn ? "opacity-70" : "opacity-0"
                          }`}
                          aria-hidden
                        />

                        <div
                          className={`pointer-events-none absolute top-[49%] left-[28%] h-[3px] w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[2px] transition-opacity duration-200 ease-out md:w-28 ${
                            lightsOn ? "opacity-70" : "opacity-0"
                          }`}
                          aria-hidden
                        />
                        <div
                          className={`pointer-events-none absolute top-[49%] left-[72%] h-[3px] w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white blur-[2px] transition-opacity duration-200 ease-out md:w-28 ${
                            lightsOn ? "opacity-70" : "opacity-0"
                          }`}
                          aria-hidden
                        />

                        <div
                          className={`pointer-events-none absolute top-[52%] left-[8%] h-20 w-44 origin-right -translate-y-1/2 -rotate-[8deg] rounded-full bg-[radial-gradient(ellipse_at_right,rgba(255,255,255,0.9),transparent_68%)] blur-[35px] transition-opacity duration-200 ease-out md:h-28 md:w-56 ${
                            lightsOn ? "opacity-[0.18]" : "opacity-0"
                          }`}
                          aria-hidden
                        />
                        <div
                          className={`pointer-events-none absolute top-[52%] right-[8%] h-20 w-44 origin-left -translate-y-1/2 rotate-[8deg] rounded-full bg-[radial-gradient(ellipse_at_left,rgba(255,255,255,0.9),transparent_68%)] blur-[35px] transition-opacity duration-200 ease-out md:h-28 md:w-56 ${
                            lightsOn ? "opacity-[0.18]" : "opacity-0"
                          }`}
                          aria-hidden
                        />
                      </div>
                    </motion.div>
                  </motion.div>
                </motion.div>

                <div className="relative z-30 hidden shrink-0 md:flex">
                  <HeroVerticalNav
                    progressKey={progressKey}
                    durationMs={slideDurationMs}
                    onPrev={goPrev}
                    onNext={goNext}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Slide 2 — TikTok video banner */}
          <div className="relative w-1/2 shrink-0 md:min-h-screen">
            <HeroVideoSlide
              active={activeSlide === 1}
              onEnded={handleVideoEnded}
              onDurationChange={handleVideoDuration}
            />
          </div>
        </motion.div>

        {/* Mobile nav — right edge */}
        <div className="absolute top-1/2 end-2 z-30 -translate-y-1/2 md:hidden">
          <HeroVerticalNav
            progressKey={progressKey}
            durationMs={slideDurationMs}
            onPrev={goPrev}
            onNext={goNext}
          />
        </div>

        {/* Desktop nav on video slide — fixed right */}
        <div
          className={`absolute top-1/2 end-6 z-30 hidden -translate-y-1/2 md:block lg:end-8 ${
            activeSlide === 1 ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <HeroVerticalNav
            progressKey={progressKey}
            durationMs={slideDurationMs}
            onPrev={goPrev}
            onNext={goNext}
          />
        </div>
      </div>
    </section>
  );
}
