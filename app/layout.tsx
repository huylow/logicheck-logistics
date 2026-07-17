import type { Metadata } from "next";
import "./globals.css";

const title = "LogiCheck - Kiểm tra chứng từ Logistics";
const description = "Ứng dụng OCR và kiểm tra tính nhất quán của Contract, Invoice, Packing List, Bill of Lading và Booking.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "vi_VN" },
  twitter: { card: "summary", title, description },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
