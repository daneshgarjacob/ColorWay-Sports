import type { Metadata } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import EmailCapture from "@/components/EmailCapture";
import PushPromptGate from "@/components/PushPromptGate";
import EmbedScripts from "@/components/EmbedScripts";
import "./globals.css";

// Self-hosted (latin variable fonts from Google Fonts, saved 10/14). next/font/google broke
// builds: Google now sometimes serves /l/font?kit=..&skey=.. URLs that Turbopack's font
// loader rejects ("queries have exactly one entry"), failing Vercel deploys at random.
const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "400 900",
  variable: "--font-inter",
  display: "swap",
});

const playfair = localFont({
  src: "./fonts/playfair-display-latin.woff2",
  weight: "700 900",
  variable: "--font-playfair",
  display: "swap",
});

const hanken = localFont({
  src: "./fonts/hanken-grotesk-latin.woff2",
  weight: "500 900",
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.colorwaysports.com"),
  title: "ColorWay Sports – Every Jersey. Every Logo. Every Detail.",
  description:
    "Every Jersey. Every Logo. Every Detail. Covering uniforms, logos, scorebugs, stadiums, and the visual design of sports.",
  openGraph: {
    title: "ColorWay Sports",
    description:
      "Every Jersey. Every Logo. Every Detail. Covering uniforms, logos, scorebugs, stadiums, and the visual design of sports.",
    siteName: "ColorWay Sports",
    type: "website",
  },
  // Google Discover only shows the big card image when a page opts in to
  // max-image-preview:large (flagged on every post by Mediavine's Discover
  // Optimizer, 2026-09-26).
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  twitter: {
    card: "summary_large_image",
    title: "ColorWay Sports",
    description:
      "Every Jersey. Every Logo. Every Detail. Covering uniforms, logos, scorebugs, stadiums, and the visual design of sports.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${hanken.variable}`}>
      <head>
        {/* Mediavine's "force all ads secure" requirement, verbatim from
            https://help.mediavine.com/force-all-ads-secure-with-a-content-security-policy
            This is deliberately the ONLY CSP directive on the site. It blocks
            insecure subresources from rendering, and it does not allowlist
            anything, so it cannot starve the ad stack the way a full
            script-src/frame-src policy would.
            ⚠️ Do NOT add `upgrade-insecure-requests` alongside it. Mediavine is
            explicit that upgrade-insecure-requests prevents block-all-mixed-content
            from applying at all, which would silently undo this. */}
        <meta httpEquiv="Content-Security-Policy" content="block-all-mixed-content" />
        <meta name="apple-mobile-web-app-title" content="ColorWay Sports" />
        <meta name="impact-site-verification" content="d7f27018-e02f-435c-8b26-94ff434d2e4c" />
        {/* RSS feed of the newest stories and Wire items (app/feed.xml). A plain
            tag, not metadata.alternates.types: pages that set their own
            alternates (canonicals) would drop it. */}
        <link rel="alternate" type="application/rss+xml" title="ColorWay Sports" href="https://www.colorwaysports.com/feed.xml" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "ColorWay Sports",
              "alternateName": "ColorWay",
              "url": "https://www.colorwaysports.com"
            })
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "ColorWay Sports",
              "alternateName": "ColorWay",
              "url": "https://www.colorwaysports.com",
              "logo": "https://www.colorwaysports.com/brand/colorway-logo.jpg",
              // Ties the domain to the brand's own X account. This belongs on the
              // publisher, NOT on a writer's Person node — the account is the
              // publication, not any individual.
              "sameAs": ["https://x.com/ColorWaySports", "https://www.linkedin.com/company/colorwaysports/"]
            })
          }}
        />
        {/* Mediavine ad script, installed verbatim from their dashboard.
            Deliberately a plain tag in <head> rather than next/script: with
            strategy="beforeInteractive" Next emits only a preload link plus a
            __next_s queue entry, so no literal <script src> tag appears in the
            server HTML for Mediavine's verifier to find. Load behaviour is
            equivalent, and this is what their install instructions specify. */}
        <script
          type="text/javascript"
          async
          data-noptimize="1"
          data-cfasync="false"
          src="//scripts.mediavine.com/tags/248fd8c4-77fb-4142-acb9-6610f6e7c3ea.js"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased">
        {children}
        <EmailCapture />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-RKP192Y1DM"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-RKP192Y1DM');
          `}
        </Script>
        {/* X and Instagram embed scripts load only on pages with an embedded
            post (components/EmbedScripts.tsx); they used to load everywhere. */}
        <EmbedScripts />
        {/* Microsoft Clarity heatmaps (Jake 11/9). lazyOnload so it waits until the
            page and the ad scripts are done. */}
        <Script id="ms-clarity" strategy="lazyOnload">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","zb3q3ogehm");`}
        </Script>
        {/* OneSignal web push. Loaded and initialised by PushPromptGate only in
            sessions where the newsletter prompt is not the one asking, so a
            reader never gets both (site audit 10/13). */}
        <PushPromptGate />
        <Script id="grow-me" strategy="afterInteractive" data-grow-initializer="">
          {`!(function(){window.growMe||((window.growMe=function(e){window.growMe._.push(e);}),(window.growMe._=[]));var e=document.createElement("script");(e.type="text/javascript"),(e.src="https://faves.grow.me/main.js"),(e.defer=!0),e.setAttribute("data-grow-faves-site-id","U2l0ZTplOGYwYTcxYy0yYzk3LTQ0NGItODFjYS03MzY4ZTViZmFlMTQ=");var t=document.getElementsByTagName("script")[0];t.parentNode.insertBefore(e,t);})();`}
        </Script>
        {/* Hide Grow's floating heart (bookmark) and share/menu buttons; Jake
            10/20: they earn nothing and crowd the phone screen. Grow's portal
            has no switch for them alone, and the "What's Next" recommended-post
            bubble rides on the same widget, so we keep Grow and hide just the
            two buttons inside its open shadow root. */}
        <Script id="grow-me-hide-buttons" strategy="afterInteractive">
          {`(function(){var n=0;var t=setInterval(function(){var r=document.getElementById("grow-me-root");if(r&&r.shadowRoot){var s=document.createElement("style");s.textContent='button[aria-label="Bookmark Page"],button[aria-label="Open Grow Menu"]{display:none!important}';r.shadowRoot.appendChild(s);clearInterval(t);}else if(++n>120){clearInterval(t);}},500);})();`}
        </Script>
      </body>
    </html>
  );
}
