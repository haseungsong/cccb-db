import { NextResponse } from "next/server";
import { getOptionalActorContext } from "@/lib/auth/actor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function esc(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getOptionalActorContext();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const supabase = createSupabaseAdminClient();
  const { data: contact } = await supabase
    .from("contacts")
    .select("name, company, job_title, email, phone, website, address, city, country")
    .eq("id", id)
    .maybeSingle();
  if (!contact) return NextResponse.json({ error: "not found" }, { status: 404 });

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${esc(contact.name)}`,
    contact.company ? `ORG:${esc(contact.company)}` : "",
    contact.job_title ? `TITLE:${esc(contact.job_title)}` : "",
    contact.email ? `EMAIL;TYPE=WORK:${esc(contact.email)}` : "",
    contact.phone ? `TEL;TYPE=CELL:${esc(contact.phone)}` : "",
    contact.website ? `URL:${esc(contact.website)}` : "",
    contact.address || contact.city
      ? `ADR;TYPE=WORK:;;${esc(contact.address ?? "")};${esc(contact.city ?? "")};;;${esc(contact.country ?? "")}`
      : "",
    "END:VCARD",
  ].filter(Boolean);

  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="contact.vcf"`,
    },
  });
}
