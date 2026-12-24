// Única puerta a la IA. Con GEMINI_API_KEY habla directo con Google; sin ella usa
// el gateway de Lovable, para que el backend anterior siga funcionando durante la mudanza.
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const LOVABLE_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

// Google ya no da los modelos 2.5 a cuentas nuevas (404).
const geminiModel = (model: string) =>
  model.replace(/^google\//, "").replace(/^gemini-2\.5-(pro|flash)$/, "gemini-3-flash-preview");

export const aiConfigured = () => !!(Deno.env.get("GEMINI_API_KEY") || Deno.env.get("LOVABLE_API_KEY"));

export function aiChat(body: { model: string; [key: string]: unknown }): Promise<Response> {
  const gemini = Deno.env.get("GEMINI_API_KEY");
  const key = gemini || Deno.env.get("LOVABLE_API_KEY");
  if (!key) throw new Error("GEMINI_API_KEY is not configured");
  return fetch(gemini ? GEMINI_URL : LOVABLE_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    // Lovable nombra los modelos "google/gemini-…"; Google, solo "gemini-…".
    body: JSON.stringify(gemini ? { ...body, model: geminiModel(body.model) } : body),
  });
}
