import NewEventForm from "@/components/NewEventForm";

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  return <NewEventForm initialType={type ?? null} />;
}
