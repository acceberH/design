import WorkStrip from "@/components/WorkStrip";

export const metadata = { title: "Work — Rebecca Huang" };

export default function WorkPage() {
  return (
    <main style={{ position: "fixed", inset: 0, background: "#f5f4ef", overflow: "hidden" }}>
      <WorkStrip />
    </main>
  );
}
