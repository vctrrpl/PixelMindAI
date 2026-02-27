import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

export async function POST(request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { operationName } = await request.json();

    if (!operationName) {
      return NextResponse.json(
        { error: 'Operation name is required' },
        { status: 400 },
      );
    }

    // Poll the operation status from Google's API
    const response = await fetch(`${BASE_URL}/${operationName}`, {
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Veo status check error:', errorText);
      return NextResponse.json(
        { error: 'Failed to check operation status', details: errorText },
        { status: response.status },
      );
    }

    const statusData = await response.json();

    if (statusData.done) {
      // Extract the video URI from the completed operation
      const videoUri =
        statusData.response?.generateVideoResponse?.generatedSamples?.[0]?.video
          ?.uri;

      return NextResponse.json({
        done: true,
        videoUri: videoUri
          ? `/api/veo/download?uri=${encodeURIComponent(videoUri)}`
          : null,
      });
    }

    return NextResponse.json({
      done: false,
    });
  } catch (error) {
    console.error('Veo status error:', error);
    return NextResponse.json(
      {
        error: 'Failed to check video status',
        details: error.message,
      },
      { status: 500 },
    );
  }
}
