import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const heebo = Heebo({
  weight: ["300", "400", "500", "700"],
  subsets: ["hebrew", "latin"],
  variable: "--font-heebo",
  display: "swap",
});

const gaId = process.env.NEXT_PUBLIC_GA_ID || "G-NYDVD3ZDS8";

export const viewport: Viewport = {
  themeColor: "#007bff",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://radio-reka.com",
  ),
  title: "רדיו רקע אמהרית | Radio Reka Amharic",
  description:
    "רדיו רקע אמהרית - שידור חי ותוכניות מוקלטות באמהרית | Radio Reka Amharic - Live Amharic broadcast and recorded programs",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/img/icons/apple-icon-180x180.png",
  },
  keywords: [
    "רדיו",
    "אמהרית",
    "radio",
    "Amharic",
    "Ethiopia",
    "Israel",
    "תוכניות מוקלטות",
    "recorded programs",
    "አማርኛ",
    "Amharic radio",
  ],
  authors: [{ name: "Radio Reka Amharic" }],
  openGraph: {
    title: "רדיו רקע אמהרית | Radio Reka Amharic",
    description: "רדיו רקע אמהרית - שידור חי ותוכניות מוקלטות באמהרית",
    type: "website",
    locale: "he_IL",
    images: [
      {
        url: "/img/icons/android-chrome-512x512.png",
        width: 512,
        height: 512,
        alt: "רדיו רקע אמהרית",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="he" dir="rtl" className={heebo.variable}>
      <body>
        {children}
        {process.env.NODE_ENV === "production" && <Analytics />}
        {process.env.NODE_ENV === "production" && gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){window.dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
