import type { Metadata } from "next";
import { FlagshipApparelDemo } from "@/components/demo/FlagshipApparelDemo";

export const metadata: Metadata = {
  title: "Threadset — custom apparel estimate demo",
  description: "Configure an illustrative apparel size run and build a clear inquiry brief.",
};

export default function ApparelDemoPage() {
  return <FlagshipApparelDemo />;
}
