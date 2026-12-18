import Demo from "./Demo";
export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; table?: string }>;
}) {
  const { view, table } = await searchParams;
  return (
    <Demo
      start={view === "sala" || view === "owner" || view === "kitchen" ? view : "menu"}
      table={typeof table === "string" ? table.trim() : ""}
    />
  );
}
