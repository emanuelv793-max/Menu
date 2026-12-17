import Demo from "./Demo";
export default async function DemoPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  return <Demo kitchen={(await searchParams).view === "kitchen"} />;
}
