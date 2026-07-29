"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";

function CountUp({ target, suffix = "", active }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!active) return;

    const duration = 1600;
    const startTime = performance.now();

    function tick(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }

    const frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target]);

  return (
    <>
      {count}
      {suffix}
    </>
  );
}

export default function StatsSection() {
  const { t } = useLanguage();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  const stats = [
    { value: 15, suffix: "+", label: t.stats.years },
    { value: 200, suffix: "K", label: t.stats.cars },
    { value: 100, suffix: "K", label: t.stats.customers },
    { value: null, display: t.stats.sameDay, label: t.stats.serviceAvailable },
    { value: 100, suffix: "%", label: t.stats.quality },
    { value: 50, suffix: "+", label: t.stats.technicians },
  ];

  return (
    <section ref={ref} className="w-full overflow-hidden bg-[#F65F06]">
      <div className="site-container site-section !pb-12 sm:!pb-14 md:!pb-16">
        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-8 md:grid-cols-3 md:gap-y-10 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-0">
          {stats.map((stat, index) => (
            <motion.div
              key={`${stat.label}-${index}`}
              initial={{ opacity: 0, y: 40, scale: 0.85 }}
              animate={
                inView
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 40, scale: 0.85 }
              }
              transition={{
                duration: 0.55,
                delay: index * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -6, scale: 1.05 }}
              className="flex cursor-pointer flex-col items-center px-1 text-center"
            >
              <motion.p
                className="text-[20px] leading-tight font-extrabold text-white sm:text-[22px] sm:leading-none md:text-[25px]"
                initial={{ opacity: 0, filter: "blur(6px)" }}
                animate={
                  inView
                    ? { opacity: 1, filter: "blur(0px)" }
                    : { opacity: 0, filter: "blur(6px)" }
                }
                transition={{
                  duration: 0.6,
                  delay: index * 0.1 + 0.15,
                }}
              >
                {stat.value === null ? (
                  stat.display
                ) : (
                  <CountUp
                    target={stat.value}
                    suffix={stat.suffix}
                    active={inView}
                  />
                )}
              </motion.p>

              <motion.p
                className="mt-2 text-[13px] font-semibold text-white sm:text-sm md:mt-2.5 md:text-base"
                initial={{ opacity: 0, y: 10 }}
                animate={
                  inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }
                }
                transition={{
                  duration: 0.4,
                  delay: index * 0.1 + 0.25,
                }}
              >
                {stat.label}
              </motion.p>

              <motion.span
                className="mt-3 h-1 w-10 origin-center bg-white"
                initial={{ scaleX: 0, opacity: 0 }}
                animate={
                  inView
                    ? { scaleX: 1, opacity: 1 }
                    : { scaleX: 0, opacity: 0 }
                }
                transition={{
                  duration: 0.45,
                  delay: index * 0.1 + 0.4,
                  ease: "easeOut",
                }}
                aria-hidden
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
