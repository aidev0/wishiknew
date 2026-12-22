import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response("not found", { status: 404 });
  const [frame] = await q<{ media_type: string; image: Buffer }>("select media_type, image from frames where id = $1", [id]);
  if (!frame) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(frame.image), {
    headers: { "content-type": frame.media_type, "cache-control": "public, max-age=31536000, immutable" },
  });
}
