import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://briefready-rosy.vercel.app"),
  title: {
    default: "BriefReady — Turn vague client requests into verified project briefs",
    template: "%s · BriefReady",
  },
  description:
    "Paste one client request. Separate what is Confirmed, Unclear, and Missing with exact quote verification, Interpretation Forks, and Reply Loop. Built by CodeVortex.",
  applicationName: "BriefReady",
  authors: [{ name: "CodeVortex" }],
  openGraph: {
    title: "BriefReady — Catch the disagreement before the work begins",
    description:
      "Turn vague client requests into clear, verified, and actionable project briefs. Never presents an assumption as a fact.",
    type: "website",
    siteName: "BriefReady",
  },
  twitter: {
    card: "summary_large_image",
    title: "BriefReady — Verified project brief reviews",
    description:
      "Exact-quote Proof Lock, Interpretation Forks, and Reply Loop contradiction detection.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#06070B" },
    { media: "(prefers-color-scheme: light)", color: "#F3EDE0" },
  ],
};

// Runs before paint to honor ?theme= param, saved preference, or prefers-color-scheme without flash
const themeInitScript = `
(function() {
  try {
    var params = new URLSearchParams(window.location.search);
    var qt = params.get('theme');
    if (qt === 'dark' || qt === 'paper') {
      document.documentElement.setAttribute('data-theme', qt);
      return;
    }
    var saved = localStorage.getItem('briefready:theme');
    if (saved === 'dark' || saved === 'paper') {
      document.documentElement.setAttribute('data-theme', saved);
      return;
    }
    var prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    document.documentElement.setAttribute('data-theme', prefersLight ? 'paper' : 'dark');
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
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
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} ${instrumentSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="apple-touch-icon" href="/icon.svg" />
      </head>
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
