import type { Metadata } from "next";
import "./globals.css";

import { AuthProvider } from "@/context/Authcontext";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "MockInterview | Interview preparation",
  description: "Build interview confidence with adaptive practice, useful feedback, and a personal readiness roadmap.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`font-sans antialiased`}>
      <body>
        <AuthProvider>
          <Navbar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
