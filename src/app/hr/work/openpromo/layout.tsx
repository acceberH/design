import { ReactNode } from "react";
import OpenPromoGate from "@/components/OpenPromoGate";

export default function HrOpenPromoLayout({ children }: { children: ReactNode }) {
  return <OpenPromoGate destination="/hr/work/openpromo">{children}</OpenPromoGate>;
}
