import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

export async function GET(request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const videoUri = searchParams.get('uri');

    if (!videoUri) {
      return NextResponse.json(
        { error: 'Video URI is required' },
        { status: 400 },
      );
    }

    // Proxy the video download through our server to hide the API key
    const response = await fetch(videoUri, {
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      redirect: 'follow',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to download video' },
        { status: response.status },
      );
    }

    const videoBuffer = await response.arrayBuffer();

    return new NextResponse(videoBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="generated-video.mp4"',
        'Content-Length': videoBuffer.byteLength.toString(),
      },
    });
  } catch (error) {
    console.error('Veo download error:', error);
    return NextResponse.json(
      {
        error: 'Failed to download video',
        details: error.message,
      },
      { status: 500 },
    );
  }
}
