import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const imageUrl = `${protocol}://${host}/og.png`;
  const title = "LogiCheck - Kiểm tra chứng từ Logistics";
  const description = "Ứng dụng OCR và kiểm tra tính nhất quán của Contract, Invoice, Packing List, Bill of Lading và Booking.";
  return {
    title,
    description,
    openGraph: { title, description, type: "website", locale: "vi_VN", images: [{ url: imageUrl, width: 1536, height: 1024, alt: "LogiCheck - Kiểm tra chứng từ Logistics" }] },
    twitter: { card: "summary_large_image", title, description, images: [imageUrl] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
