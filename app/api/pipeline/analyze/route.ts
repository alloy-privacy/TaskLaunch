import { NextRequest, NextResponse } from 'next/server';
import { audioAi, ai } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured in the server environment.' },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const audioFile = formData.get('audio');
    const topicHint = String(formData.get('topic') || '').slice(0, 300);

    if (!audioFile || !(audioFile instanceof File)) {
      return NextResponse.json({ error: 'Please upload a valid audio file (MP3/WAV).' }, { status: 400 });
    }

    if (audioFile.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: 'Audio file must be under 15 MB for browser upload.' }, { status: 400 });
    }

    const bytes = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(bytes).toString('base64');
    const mimeType = audioFile.type && audioFile.type.startsWith('audio/') ? audioFile.type : 'audio/mp3';

    // Step 1: Transcribe uploaded audio using gemini-3.5-transcribe (v1beta)
    const transcriptRes = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        { type: 'audio', data: base64Audio, mime_type: mimeType },
        { type: 'text', text: 'Transcribe this documentary voice-over accurately with natural sentence punctuation.' },
      ],
      store: false,
    });

    const transcript = transcriptRes.output_text?.trim() || '';
    if (!transcript) {
      return NextResponse.json({ error: 'Empty transcription returned from audio model.' }, { status: 502 });
    }

    // Step 2: Generate structured documentary storyboard beats from transcript
    const planRes = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Analyze this documentary voice-over transcript${topicHint ? ` (Topic: ${topicHint})` : ''} and propose a fast-paced Remotion dual-mode visual beat sheet alternating between "editorial" (Mode A motion graphics) and "computer-ui" (Mode B browser/screen mockup). Keep cuts every 2-5 seconds for editorial shots and 5-8 seconds for complex charts or browser UI.\n\nTranscript:\n${transcript}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            summary: { type: 'string' },
            beats: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  mode: { type: 'string' },
                  eyebrow: { type: 'string' },
                  headline: { type: 'string' },
                  suggestedAssetQuery: { type: 'string' },
                  sfx: { type: 'string' },
                },
                required: ['mode', 'eyebrow', 'headline', 'suggestedAssetQuery', 'sfx'],
              },
            },
          },
          required: ['title', 'summary', 'beats'],
        },
      },
      store: false,
    });

    const storyboard = JSON.parse(planRes.output_text?.trim() || '{}');

    return NextResponse.json({
      fileName: audioFile.name,
      sizeBytes: audioFile.size,
      transcript,
      storyboard,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Audio analysis failed' },
      { status: 500 }
    );
  }
}
