export async function getEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");
  
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: "models/text-embedding-004",
      content: { parts: [{ text }] }
    })
  });
  
  if (!res.ok) {
    const errorText = await res.text();
    console.error("Embedding API error", res.status, errorText);
    throw new Error(`Embedding API returned ${res.status}`);
  }
  
  const data = await res.json();
  return data.embedding.values;
}
