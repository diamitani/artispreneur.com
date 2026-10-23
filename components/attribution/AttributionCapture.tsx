"use client";

/**
 * WS12 landing capture. Mount once on marketing landings (root layout
 * seam, coordinator wires it): on mount it resolves first-touch
 * attribution from the URL + ap_attr cookie and emits landing_view with
 * the spec 1.2 properties through /api/events. Renders nothing and
 * never throws; with no UTMs and no live cookie it does nothing.
 */
import { useEffect } from "react";
import { captureAttributionOnLanding } from "@/lib/attribution-core";

export default function AttributionCapture() {
  useEffect(() => {
    captureAttributionOnLanding();
  }, []);
  return null;
}
