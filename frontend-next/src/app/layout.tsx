import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { EngineDrawer } from "@/components/EngineDrawer";
import { SiteFooter } from "@/components/SiteFooter";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cinematch AI | Cobalt Archive",
  description:
    "Editorial movie discovery and ML-powered recommendation platform powered by Django REST Framework, PySpark ALS, and TMDB.",
};

// Zero-flicker theme initialization: Light mode is the default for first-time visitors.
const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('cinematch-theme');
    var theme = (saved === 'dark' || saved === 'light') ? saved : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" className={ibmPlexMono.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* Cabinet Grotesk via Fontshare (approved provider). */}
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@400,500,600,700&display=swap"
        />
        {/*
          Note: Larken is intentionally NOT loaded from the tokenized typographer.io prototype URL.
          Add licensed Larken WOFF2 files under /public/fonts/ and wire @font-face in globals.css.
          Until then, --font-editorial gracefully falls back to Georgia serif.
        */}
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <AppProvider>
          <SiteHeader />
          <EngineDrawer />
          <main className="flex-1 w-full">{children}</main>
          <SiteFooter />
        </AppProvider>
      </body>
    </html>
  );
}
