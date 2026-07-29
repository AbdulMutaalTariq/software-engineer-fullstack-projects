import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AboutPageContent from "@/components/AboutPageContent";

export const metadata = {
  title: "About Us | Royal Wing Auto Garage",
  description:
    "Royal Wing Auto Garage in Dubai — fixing cars and trucks with trusted quality work since 2001.",
};

export default function AboutPage() {
  return (
    <main className="flex-1">
      <Navbar />
      <AboutPageContent />
      <Footer />
    </main>
  );
}
