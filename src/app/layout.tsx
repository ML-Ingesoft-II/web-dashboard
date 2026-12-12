import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./providers";

// Tipografía del panel web según el sistema de diseño: Roboto 400, 500 y 700.
// El archivo va en el repo para que la construcción no dependa de Google Fonts.
const roboto = localFont({
  src: "./fuentes/roboto-latin.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-roboto",
});

export const metadata: Metadata = {
  title: "Tire — Panel del despachador",
  description: "Panel web del despachador del sistema Tire.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={roboto.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
