export async function POST(req: Request) {
  const { text } = await req.json();
  if (!text?.trim()) return new Response('missing text', { status: 400 });

  const tts = await fetch('http://localhost:5050/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!tts.ok) return new Response('TTS server error', { status: 502 });

  const audio = await tts.arrayBuffer();
  return new Response(audio, {
    headers: { 'Content-Type': 'audio/wav' },
  });
}
