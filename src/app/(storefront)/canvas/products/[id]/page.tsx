import { PreviewProductGate } from "@/components/admin/PreviewProductGate";
import { isProCheckoutEnabled } from "@/lib/billing/midtrans";

export default function CanvasEditProductPage() {
  return <PreviewProductGate proCheckoutAvailable={isProCheckoutEnabled()} />;
}
