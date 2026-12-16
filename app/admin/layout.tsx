import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../globals.css";
import "../admin-base.css";
import "../admin-design.css";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
