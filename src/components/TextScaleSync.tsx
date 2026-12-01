"use client";

import { useEffect } from "react";
import { getSettings } from "@/store";

export function TextScaleSync(): null {
  useEffect(() => {
    void getSettings().then((settings) => {
      document.documentElement.style.setProperty(
        "--text-scale",
        String(settings.textScale ?? 1),
      );
    });
  }, []);

  return null;
}

