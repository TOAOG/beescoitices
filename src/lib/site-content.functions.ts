import { createServerFn } from "@tanstack/react-start";

export const getSiteContent = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("site_content")
    .select("content")
    .eq("id", "default")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.content ?? null) as Record<string, unknown> | null;
});

export const saveSiteContentFn = createServerFn({ method: "POST" })
  .inputValidator((input: { password: string; content: Record<string, unknown> }) => {
    if (!input || typeof input !== "object") throw new Error("Invalid payload");
    if (typeof input.password !== "string") throw new Error("Missing password");
    if (!input.content || typeof input.content !== "object") throw new Error("Invalid content");
    return input;
  })
  .handler(async ({ data }) => {
    const expected = process.env.ADMIN_PASSWORD;
    if (!expected) throw new Error("ADMIN_PASSWORD not configured");
    if (data.password !== expected) throw new Error("Senha inválida");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("site_content")
      .upsert(
        { id: "default", content: data.content, updated_at: new Date().toISOString() },
        { onConflict: "id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });