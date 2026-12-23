import { NewProductDraftForm } from "@/components/admin/NewProductDraftForm";

export default async function CanvasEditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <NewProductDraftForm localPreview productId={id} />;
}
