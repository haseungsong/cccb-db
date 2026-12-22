import type { SupabaseClient } from "@supabase/supabase-js";
import { saveContactProfilePhotoBytes } from "@/lib/contacts/photo";

export function extractInstagramHandle(value: string | null | undefined) {
  if (!value) return "";
  const text = value.trim();
  const urlMatch = text.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  if (urlMatch) return urlMatch[1].replace(/\/$/, "");
  const handleMatch = text.match(/^@?([A-Za-z0-9._]{2,30})$/);
  return handleMatch ? handleMatch[1] : "";
}

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
};

export async function fetchInstagramProfilePhoto(
  supabase: SupabaseClient,
  contactId: string,
  website: string | null | undefined,
) {
  const handle = extractInstagramHandle(website);
  if (!handle) throw new Error("인스타그램 주소가 없습니다.");

  const pageResponse = await fetch(`https://www.instagram.com/${handle}/`, {
    headers: BROWSER_HEADERS,
    redirect: "follow",
  });
  if (!pageResponse.ok) {
    throw new Error(`인스타그램 프로필을 열 수 없습니다 (${pageResponse.status}).`);
  }
  const html = await pageResponse.text();
  const ogImage =
    html.match(/property="og:image"\s+content="([^"]+)"/)?.[1] ??
    html.match(/content="([^"]+)"\s+property="og:image"/)?.[1];
  if (!ogImage) throw new Error("프로필 사진을 찾지 못했습니다.");
  const imageUrl = ogImage.replace(/&amp;/g, "&");

  const imageResponse = await fetch(imageUrl, { headers: BROWSER_HEADERS });
  if (!imageResponse.ok) {
    throw new Error(`프로필 사진 다운로드 실패 (${imageResponse.status}).`);
  }
  const contentType = imageResponse.headers.get("content-type") ?? "image/jpeg";
  if (!contentType.startsWith("image/")) {
    throw new Error("프로필 사진 형식이 올바르지 않습니다.");
  }
  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  if (buffer.length < 1024) throw new Error("프로필 사진이 너무 작습니다.");
  const saved = await saveContactProfilePhotoBytes(supabase, contactId, buffer, contentType);
  const followers = parseFollowersFromHtml(html);
  await supabase
    .from("contacts")
    .update({
      instagram_handle: handle.toLowerCase(),
      ...(followers
        ? { followers_count: followers, followers_updated_at: new Date().toISOString() }
        : {}),
    })
    .eq("id", contactId);
  return saved;
}

export function parseFollowersFromHtml(html: string): number | null {
  const description =
    html.match(/property="og:description"\s+content="([^"]+)"/)?.[1] ??
    html.match(/content="([^"]+)"\s+property="og:description"/)?.[1] ??
    "";
  const match = description.match(/([0-9]+(?:[.,][0-9]+)?)\s*([KMkm])?\s*(?:Followers|seguidores)/i);
  if (!match) return null;
  const value = parseFloat(match[1].replace(",", "."));
  const unit = (match[2] ?? "").toLowerCase();
  if (unit === "m") return Math.round(value * 1_000_000);
  if (unit === "k") return Math.round(value * 1_000);
  return Math.round(value);
}

export function formatFollowers(count: number | null | undefined) {
  if (!count) return "";
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(count);
}
