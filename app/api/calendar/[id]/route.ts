import { getEvent, getSections } from "@/lib/queries";
import { buildIcs } from "@/lib/ics";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = getEvent(id);
  if (!event) return new Response("Not found", { status: 404 });

  const includeTasks = new URL(request.url).searchParams.get("tasks") === "1";
  const ics = buildIcs(event, includeTasks ? getSections(id) : [], includeTasks);
  const slug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "event";

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}${includeTasks ? "-with-tasks" : ""}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
