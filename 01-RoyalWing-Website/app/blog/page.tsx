import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BlogsGridSection from "@/components/BlogsGridSection";

export const metadata = {
  title: "Blog | Royal Wing Auto Garage",
  description:
    "Automotive tips, workshop insights, and vehicle care guides from Royal Wing Auto Garage.",
};

export default function BlogPage() {
  return (
    <main className="flex-1">
      <Navbar />
      <BlogsGridSection />
      <Footer />
    </main>
  );
}
