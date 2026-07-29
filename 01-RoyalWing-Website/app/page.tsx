import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import TikTokVideosSection from "@/components/TikTokVideosSection";
import TikTokVideoBannerShowcase from "@/components/TikTokVideoBannerShowcase";
import StatsSection from "@/components/StatsSection";
import ServicesSection from "@/components/ServicesSection";
import CustomServiceCTA from "@/components/CustomServiceCTA";
import BrandsSection from "@/components/BrandsSection";
import PaymentPartnersSection from "@/components/PaymentPartnersSection";
import AboutGarageSection from "@/components/AboutGarageSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import ReviewsCTA from "@/components/ReviewsCTA";
import AppointmentCTA from "@/components/AppointmentCTA";
import ContactIntroSection from "@/components/ContactIntroSection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="flex-1">
      <Navbar />
      <HeroSection />
      <StatsSection />
      <TikTokVideosSection />
      <TikTokVideoBannerShowcase />
      <ServicesSection />
      <CustomServiceCTA />
      <BrandsSection />
      <PaymentPartnersSection />
      <AboutGarageSection />
      <AppointmentCTA />
      <TestimonialsSection />
      <ReviewsCTA />
      <ContactIntroSection />
      <Footer />
    </main>
  );
}
