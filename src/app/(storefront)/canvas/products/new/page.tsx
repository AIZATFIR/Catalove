import { PreviewProductGate } from "@/components/admin/PreviewProductGate";
import { isProCheckoutEnabled } from "@/lib/billing/midtrans";

export default function CanvasNewProductPage() {
  return <PreviewProductGate proCheckoutAvailable={isProCheckoutEnabled()} />;
}
