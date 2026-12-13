import { ReactNode } from "react";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lux flex flex-col min-h-screen">
      {children}
    </div>
  );
}
