"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import EstimateModal from "./EstimateModal";
import ServicesHeroSection from "./ServicesHeroSection";
import ServicesManualSection from "./ServicesManualSection";
import TestimonialsSection from "./TestimonialsSection";

export default function ServicesPageContent() {
  const { t } = useLanguage();
  const [estimateOpen, setEstimateOpen] = useState(false);
  const bookLabel = t.pages.services.hero.bookAppointment;

  return (
    <>
      <ServicesHeroSection onBookAppointment={() => setEstimateOpen(true)} />
      <ServicesManualSection />
      <TestimonialsSection />
      <EstimateModal
        open={estimateOpen}
        onClose={() => setEstimateOpen(false)}
        title={bookLabel}
        submitLabel={bookLabel}
      />
    </>
  );
}
