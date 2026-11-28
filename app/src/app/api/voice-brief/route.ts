import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { text } = (await req.json()) as { text?: string };
    if (!text?.trim()) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    const voiceId =
      process.env.ELEVENLABS_VOICE_ID?.trim() || "EXAVITQu4vr4xnSDxMaL";

    if (!apiKey) {
      return NextResponse.json(
        {
          fallback: true,
          text,
          reason: "ELEVENLABS_API_KEY not configured — using browser speech fallback",
        },
        {
          status: 200,
          headers: { "X-Voice-Mode": "browser-tts-fallback" },
        }
      );
    }

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: text.slice(0, 600),
          model_id: "eleven_flash_v2_5",
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.78,
          },
        }),
        signal: AbortSignal.timeout(20000),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        {
          fallback: true,
          text,
          reason: `ElevenLabs API fallback (${response.status}): ${errText.slice(0, 120)}`,
        },
        {
          status: 200,
          headers: { "X-Voice-Mode": "browser-tts-fallback" },
        }
      );
    }

    const audioBuffer = await response.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "X-Voice-Mode": "elevenlabs-tts",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        fallback: true,
        text: "",
        reason:
          error instanceof Error ? error.message : "Voice brief error",
      },
      { status: 200, headers: { "X-Voice-Mode": "browser-tts-fallback" } }
    );
  }
}
