import type { Metadata } from "next";
import "./globals.css";
import "./grafana.css";
import "./gpu-experiment.css";
import "./cluster-usage.css";

export const metadata: Metadata = {
  title: "SHANKS — Seu laboratório distribuído",
  description: "Transforme computadores, Raspberry Pis e VMs em um laboratório de dados e IA distribuída. Conheça o SHANKS, seus recursos e sua arquitetura Hadoop e Spark.",
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  openGraph: { title: "SHANKS — Máquinas diferentes. Uma só potência.", description: "Conecte. Processe. Aprenda. Seu laboratório de dados e IA distribuída.", locale: "pt_BR", type: "website" },
  icons: {
    icon: "/favicon.svg?v=straw-hat",
    shortcut: "/favicon.svg?v=straw-hat",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}
