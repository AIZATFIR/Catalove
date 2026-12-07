"use client";

import { useEffect, useState } from "react";
import { isPublicOrderIntakeEnabled } from "@/lib/services/public-order-intake";

export type PublicOrderIntakeStatus = "checking" | "enabled" | "disabled";

export function usePublicOrderIntake() {
  const [status, setStatus] = useState<PublicOrderIntakeStatus>("checking");

  useEffect(() => {
    let active = true;
    void isPublicOrderIntakeEnabled().then((enabled) => {
      if (active) setStatus(enabled ? "enabled" : "disabled");
    });
    return () => {
      active = false;
    };
  }, []);

  return status;
}
