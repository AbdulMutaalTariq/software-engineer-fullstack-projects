import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ServicesPageContent from "@/components/ServicesPageContent";

export const metadata = {
  title: "Services | Royal Wing Auto Garage",
  description:
    "Explore Royal Wing premium automotive services in Dubai — repairs, maintenance, diagnostics, and more.",
};

export default function ServicesPage() {
  return (
    <main className="flex-1">
      <Navbar />
      <ServicesPageContent />
      <Footer />
    </main>
  );
}
