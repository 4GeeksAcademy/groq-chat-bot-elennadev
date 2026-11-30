import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Consulting AI Assistant",
  description: "Prototipo de chat con la API de Groq y métricas de tokens.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f5f6f8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
