import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Diretório de serviços automotivos · Orlando, FL",
    template: "%s · Diretório Auto Orlando",
  },
  description: "Oficinas e serviços automotivos na região de Orlando, com foco em Kissimmee e MetroWest.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            Diretório Auto Orlando
          </Link>
        </header>
        {children}
        <footer className="site-footer">
          Informações podem estar desatualizadas. Confirme horários e preços diretamente com o estabelecimento.
        </footer>
      </body>
    </html>
  );
}
