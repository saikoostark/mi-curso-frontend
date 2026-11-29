import type { Metadata } from "next";
import { grotesk, inter, jakarta } from "@/lib/fonts";
import { AppProviders } from "@/components/app-providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "MiCurso — learn what you love",
  description:
    "Courses in your language, taught by people who ship. Seven switchable themes.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} ${grotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('micurso-theme');if(t){document.documentElement.dataset.theme=t;}else{document.documentElement.dataset.theme='vibrant';}}catch(e){}`,
          }}
        />
      </head>
      <body className="bg-[var(--bg)] font-[family-name:var(--font-inter)] text-[var(--text)]">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
