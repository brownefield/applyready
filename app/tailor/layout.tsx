import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tailor — ApplyReady",
  robots: { index: false, follow: false },
};

export default function TailorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
