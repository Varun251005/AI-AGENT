import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';

const ollama = createOpenAI({
  baseURL: 'http://localhost:11434/v1',
  apiKey: 'ollama', // Required by OpenAI SDK but ignored by Ollama
});

export async function POST(req: Request) {
  const { messages } = await req.json();

  // The frontend AI SDK sends 'parts' instead of 'content' for UI messages
  const safeMessages = (messages || []).map((msg: any) => {
    let extractedText = msg.content || '';
    if (!extractedText && msg.parts && Array.isArray(msg.parts)) {
      extractedText = msg.parts.map((p: any) => p.type === 'text' ? p.text : '').join('');
    }
    return {
      role: msg.role,
      content: extractedText,
    };
  });

  const result = streamText({
    model: ollama('qwen2.5:0.5b'),
    system: 'You are a helpful, concise AI assistant running locally.',
    messages: safeMessages,
  });

  return result.toUIMessageStreamResponse();
}
