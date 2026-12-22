import { NextResponse } from "next/server";
import { getOptionalActorContext } from "@/lib/auth/actor";
import { saveContactProfilePhotoBytes } from "@/lib/contacts/photo";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

export async function POST(request: Request) {
  const actor = await getOptionalActorContext();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File);
  if (files.length === 0) return NextResponse.json({ error: "no files" }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  let done = 0;
  let failed = 0;
  const failures: string[] = [];

  for (const file of files) {
    const handle = file.name.replace(/\.[^.]+$/, "").toLowerCase();
    try {
      const { data: contact } = await supabase
        .from("contacts")
        .select("id")
        .eq("instagram_handle", handle)
        .limit(1)
        .maybeSingle();
      if (!contact) throw new Error("not found");
      await saveContactProfilePhotoBytes(
        supabase,
        contact.id,
        Buffer.from(await file.arrayBuffer()),
        file.type || "image/jpeg",
      );
      done += 1;
    } catch {
      failed += 1;
      failures.push(handle);
    }
  }
  return NextResponse.json({ done, failed, failures });
}
