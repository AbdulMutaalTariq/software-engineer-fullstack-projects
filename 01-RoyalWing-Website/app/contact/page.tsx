import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContactPageContent from "@/components/ContactPageContent";

export const metadata = {
  title: "Contact | Royal Wing Auto Garage",
  description:
    "Contact Royal Wing Auto Garage in Dubai for bookings, roadside support, and workshop enquiries.",
};

export default function ContactPage() {
  return (
    <main className="flex-1">
      <Navbar />
      <ContactPageContent />
      <Footer />
    </main>
  );
}
