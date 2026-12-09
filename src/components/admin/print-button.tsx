"use client";

import { Printer } from "lucide-react";
import { buttonPrimary } from "./admin-ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={buttonPrimary}>
      <Printer className="h-4 w-4" strokeWidth={1.8} aria-hidden />
      Print or save as PDF
    </button>
  );
}
