import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MaschTech — CRM Operacional",
  description:
    "CRM interno da MaschTech para prospecção, entregas no prazo e carteira recorrente.",
};

export const viewport: Viewport = {
  themeColor: "#090D16",
  width: "device-width",
  initialScale: 1,
};

const appInitScript = `
  (function() {
    var root = document.documentElement;
    try {
      var storedTheme = localStorage.getItem('masch-os-theme');
      var theme = storedTheme === 'light' ? 'light' : 'dark';
      root.classList.remove('dark', 'light');
      root.classList.add(theme);
      root.dataset.theme = theme;
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', theme === 'light' ? '#F8FAFC' : '#090D16');
    } catch (e) {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
    }
    try {
      var storedMode = localStorage.getItem('masch-os-sidebar-mode');
      var mode = (storedMode === 'compact' || storedMode === 'hidden' || storedMode === 'expanded')
        ? storedMode
        : 'expanded';
      root.dataset.sidebarMode = mode;

      var rawWidth = Number(localStorage.getItem('masch-os-sidebar-width'));
      var width = (!isNaN(rawWidth) && rawWidth >= 200 && rawWidth <= 320) ? Math.round(rawWidth) : 244;
      root.style.setProperty('--sidebar-width', width + 'px');
    } catch (e) {
      root.dataset.sidebarMode = 'expanded';
      root.style.setProperty('--sidebar-width', '244px');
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
      lang="pt-BR"
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable} dark`}
      data-sidebar-mode="expanded"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: appInitScript }} />
      </head>
      <body className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] selection:bg-[#94A3B8]/25 selection:text-[var(--text-primary)]">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
