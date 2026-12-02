import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { chemin } from "@/lib/chemin";
import "./globals.css";

// La police est téléchargée une fois au build puis servie par l'app elle-même :
// aucune requête vers Google à l'usage.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "My Money",
  description: "Ce qu'il te reste jusqu'à la prochaine paye. Tes données restent sur ton appareil.",
  applicationName: "My Money",
  manifest: chemin("/manifest.webmanifest"),
  icons: {
    icon: [
      { url: chemin("/icons/favicon-32.png"), sizes: "32x32", type: "image/png" },
      { url: chemin("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
    ],
    apple: chemin("/icons/apple-touch-icon.png"),
  },
  appleWebApp: { capable: true, title: "My Money", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0d" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={inter.variable}>
      <body>
        <AppShell>{children}</AppShell>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
