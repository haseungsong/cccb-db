import { NextResponse } from "next/server";
import { getOptionalActorContext } from "@/lib/auth/actor";
import { saveContactProfilePhotoBytes } from "@/lib/contacts/photo";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { unzipSync } from "fflate";

export const maxDuration = 300;

export async function POST(request: Request) {
  const actor = await getOptionalActorContext();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const uploaded = formData.getAll("photos").filter((f): f is File => f instanceof File);
  const files: Array<{ name: string; buffer: Buffer }> = [];
  for (const file of uploaded) {
    if (file.name.toLowerCase().endsWith(".zip")) {
      const entries = unzipSync(new Uint8Array(await file.arrayBuffer()));
      for (const [name, data] of Object.entries(entries)) {
        if (/\.(jpe?g|png|webp)$/i.test(name) && !name.startsWith("__MACOSX")) {
          files.push({ name: name.split("/").pop() ?? name, buffer: Buffer.from(data) });
        }
      }
    } else {
      files.push({ name: file.name, buffer: Buffer.from(await file.arrayBuffer()) });
    }
  }
  if (files.length === 0) return NextResponse.json({ error: "no files" }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  let done = 0;
  let failed = 0;
  const failures: string[] = [];

  for (const file of files) {
    const handle = file.name.replace(/\.[^.]+$/, "").toLowerCase();
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(handle);
      const { data: contact } = await supabase
        .from("contacts")
        .select("id")
        .eq(isUuid ? "id" : "instagram_handle", handle)
        .limit(1)
        .maybeSingle();
      if (!contact) throw new Error("not found");
      await saveContactProfilePhotoBytes(supabase, contact.id, file.buffer, "image/jpeg");
      done += 1;
    } catch {
      failed += 1;
      failures.push(handle);
    }
  }
  return NextResponse.json({ done, failed, failures });
}
