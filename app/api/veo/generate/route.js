import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { prompt, aspectRatio, resolution, negativePrompt, durationSeconds } =
      await request.json();

    if (!prompt || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 },
      );
    }

    // Build generation config
    const config = {};
    if (aspectRatio) config.aspectRatio = aspectRatio;
    if (resolution) config.resolution = resolution;
    if (negativePrompt) config.negativePrompt = negativePrompt;
    if (durationSeconds) config.durationSeconds = parseInt(durationSeconds);
    config.personGeneration = 'allow_all';

    // Start the video generation operation
    const operation = await ai.models.generateVideos({
      model: 'veo-3.1-generate-preview',
      prompt: prompt,
      config,
    });

    // Return the operation name for polling
    return NextResponse.json({
      success: true,
      operationName: operation.name,
    });
  } catch (error) {
    console.error('Veo generate error:', error);

    // Extract the real error message from Google API errors
    let errorMessage = 'Failed to start video generation';
    let statusCode = 500;

    if (error.message) {
      try {
        // Google API errors often have JSON in the message
        const parsed = JSON.parse(error.message);
        if (parsed.error?.message) {
          errorMessage = parsed.error.message;
          statusCode = parsed.error.code || 500;
        }
      } catch {
        // If not JSON, use the raw message
        errorMessage = error.message;
      }
    }

    if (error.status === 429 || statusCode === 429) {
      errorMessage =
        'API quota exceeded. Please check your Gemini API plan and billing at https://ai.google.dev/gemini-api/docs/rate-limits';
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        details: error.message,
      },
      { status: statusCode },
    );
  }
}
