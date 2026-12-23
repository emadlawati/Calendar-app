import type { Metadata, Viewport } from "next";
/**
 * The three themes' typefaces, shipped with the app.
 *
 * They came from next/font/google, which downloads them while building. Google
 * now sometimes answers with addresses this Next cannot parse, and the whole
 * build fails at random. A browser still only downloads the faces and the
 * character ranges a page actually uses. The names are set in globals.css.
 */
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/700-italic.css";
import "@fontsource/karla/400.css";
import "@fontsource/karla/500.css";
import "@fontsource/karla/600.css";
import "@fontsource/karla/700.css";
import "@fontsource/bricolage-grotesque/400.css";
import "@fontsource/bricolage-grotesque/600.css";
import "@fontsource/bricolage-grotesque/700.css";
import "@fontsource/dm-mono/400.css";
import "@fontsource/dm-mono/500.css";
import "@fontsource/marcellus/400.css";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "./globals.css";
import { SessionProvider } from "@/components/SessionProvider";
import ThemeProvider from "@/components/ThemeProvider";
import LedgerDueProvider from "@/components/LedgerDueProvider";

export const metadata: Metadata = {
  title: "Our Calendar",
  description: "A private library of days kept together.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Our Calendar",
  },
};

export const viewport: Viewport = {
  themeColor: "#3F5136",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme-id");if(t==="coffee"||t==="observatory"||t==="reading-room")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <ThemeProvider>
          <SessionProvider>
            {/* Inside the session, so the count is never fetched signed-out. */}
            <LedgerDueProvider>
              {children}
            </LedgerDueProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
