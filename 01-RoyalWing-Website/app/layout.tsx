import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono, Noto_Sans_Arabic } from "next/font/google";
import { LanguageProvider } from "@/context/LanguageContext";
import { LOCALE_STORAGE_KEY } from "@/locales";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoArabic = Noto_Sans_Arabic({
  variable: "--font-noto-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Royal Wing Auto Garage",
  description:
    "Premium automotive service in Dubai — repairs, maintenance, and expert care for your vehicle.",
};

const localeBootScript = `
(function () {
  try {
    var key = ${JSON.stringify(LOCALE_STORAGE_KEY)};
    var stored = localStorage.getItem(key);
    if (stored === "ar" || stored === "en") {
      document.documentElement.lang = stored;
      document.documentElement.dir = stored === "ar" ? "rtl" : "ltr";
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <Script
          id="locale-boot"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: localeBootScript }}
        />
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
