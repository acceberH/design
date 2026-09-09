import { notFound } from "next/navigation";
import { getGalleryItem } from "../data";
import GalleryDetailClient from "./GalleryDetailClient";

export default async function GalleryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = getGalleryItem(slug);
  if (!item) notFound();

  return <GalleryDetailClient item={item} />;
}
