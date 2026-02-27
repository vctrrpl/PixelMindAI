'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Video,
  Sparkles,
  Loader2,
  Download,
  AlertTriangle,
  Send,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Clock,
  Film,
  MonitorPlay,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useCanvas } from '@/context/context';

const QUICK_PROMPTS = [
  {
    label: '🎬 Cinematic landscape',
    prompt:
      'A breathtaking cinematic aerial shot of mountains at golden hour, dramatic lighting with clouds casting shadows, smooth drone movement',
  },
  {
    label: '🌊 Ocean waves',
    prompt:
      'Slow-motion waves crashing on a rocky shoreline at sunset, foam and mist catching the warm light, ambient ocean sounds',
  },
  {
    label: '🌆 City timelapse',
    prompt:
      'A stunning timelapse of a futuristic city skyline transitioning from day to night, lights turning on, traffic flowing like rivers of light',
  },
  {
    label: '🔥 Abstract fluid',
    prompt:
      'Colorful abstract fluid art in motion, swirling metallic gold and deep blue paint, macro lens, mesmerizing and hypnotic movement',
  },
  {
    label: '🌸 Nature closeup',
    prompt:
      'A macro slow-motion shot of a flower blooming, petals unfurling with morning dew drops, soft bokeh background, gentle ambient music',
  },
  {
    label: '🚀 Space journey',
    prompt:
      'A cinematic journey through space, flying past nebulae and galaxies, stars streaking by, epic orchestral soundtrack, ultra-realistic',
  },
];

const ASPECT_RATIOS = [
  { value: '16:9', label: '16:9 Landscape', icon: '🖥️' },
  { value: '9:16', label: '9:16 Portrait', icon: '📱' },
];

const RESOLUTIONS = [
  { value: '720p', label: '720p HD' },
  { value: '1080p', label: '1080p Full HD' },
];

const DURATIONS = [
  { value: '4', label: '4s' },
  { value: '6', label: '6s' },
  { value: '8', label: '8s' },
];

export function AIVideoGenerator() {
  const { setVideoPreview } = useCanvas();

  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [showNegativePrompt, setShowNegativePrompt] = useState(false);
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [resolution, setResolution] = useState('720p');
  const [duration, setDuration] = useState('8');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [videoGenerated, setVideoGenerated] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');

  const pollingRef = useRef(null);
  const timerRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startTimer = () => {
    setElapsedTime(0);
    timerRef.current = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const pollStatus = async (operationName) => {
    try {
      const response = await fetch('/api/veo/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operationName }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to check video status');
      }

      if (data.done) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
        stopTimer();

        if (data.videoUri) {
          setVideoPreview(data.videoUri);
          setVideoGenerated(true);
          setStatusMessage('Video generated successfully!');
        } else {
          setError(
            'Video generation completed but no video was returned. The content may have been blocked by safety filters.',
          );
        }
        setIsGenerating(false);
      } else {
        setStatusMessage('AI is crafting your video...');
      }
    } catch (err) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
      stopTimer();
      setError(err.message);
      setIsGenerating(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setError(null);
    setVideoPreview(null);
    setStatusMessage('Starting video generation...');
    startTimer();

    try {
      const response = await fetch('/api/veo/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
          resolution,
          negativePrompt: negativePrompt.trim() || undefined,
          durationSeconds: duration,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to start video generation');
      }

      setStatusMessage(
        'Video generation started. This may take 1-6 minutes...',
      );

      // Poll for status every 10 seconds
      pollingRef.current = setInterval(() => {
        pollStatus(data.operationName);
      }, 10000);
    } catch (err) {
      stopTimer();
      setError(err.message);
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    setVideoPreview(null);
    setVideoGenerated(false);
    setError(null);
    setStatusMessage('');
    setElapsedTime(0);
  };

  const handleAbort = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    stopTimer();
    setIsGenerating(false);
    setStatusMessage('');
    setElapsedTime(0);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && prompt.trim()) {
        handleGenerate();
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Success Message */}
      {videoGenerated && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-emerald-300">
                Video generated successfully!
              </p>
              <p className="text-xs text-emerald-300/60 mt-0.5">
                Preview is shown in the canvas area
              </p>
            </div>
          </div>
          <Button
            onClick={handleReset}
            size="sm"
            variant="outline"
            className="mt-3 w-full gap-2 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Generate Another
          </Button>
        </div>
      )}

      {/* Generation Progress */}
      {isGenerating && (
        <div className="rounded-xl border-cyan-400/5 bg-cyan-400/10 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="relative">
              <Loader2 className="h-5 w-5 text-cyan-400 animate-spin" />
              <div className="absolute inset-0 h-5 w-5 rounded-full bg-cyan-400/20 animate-ping" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-300">
                {statusMessage}
              </p>
              <p className="text-xs text-white/40 mt-0.5">
                Elapsed: {formatTime(elapsedTime)}
              </p>
            </div>
          </div>
          {/* Progress bar animation */}
          <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-linear-to-r from-blue-500 via-cyan-500 to-blue-500 rounded-full animate-pulse"
              style={{
                width: `${Math.min(95, (elapsedTime / 360) * 100)}%`,
                transition: 'width 1s ease-out',
              }}
            />
          </div>
          <Button
            onClick={handleAbort}
            size="sm"
            variant="outline"
            className="mt-3 w-full gap-2 border-red-500/30 text-red-300 hover:bg-red-500/10"
          >
            <XCircle className="h-3.5 w-3.5" />
            Cancel Generation
          </Button>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-300">
                Generation Failed
              </p>
              <p className="text-xs text-red-300/70 mt-1">{error}</p>
            </div>
          </div>
          <Button
            onClick={handleGenerate}
            size="sm"
            variant="outline"
            className="mt-3 w-full gap-2 border-red-500/30 text-red-300 hover:bg-red-500/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Prompt Input */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-white/70 flex items-center gap-2">
          <Film className="h-4 w-4 text-cyan-400" />
          Video Prompt
        </label>
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe the video you want to generate... Include details about scene, camera movement, lighting, and audio."
            className="w-full min-h-[100px] max-h-[200px] p-3 pr-12 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-white/30 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
            disabled={isGenerating}
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            <span className="text-xs text-white/30">{prompt.length}</span>
          </div>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-white/40 uppercase tracking-wider">
          Quick ideas
        </p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              onClick={() => setPrompt(item.prompt)}
              disabled={isGenerating}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Configuration */}
      <div className="space-y-3">
        {/* Aspect Ratio */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-white/50 flex items-center gap-2">
            <MonitorPlay className="h-3.5 w-3.5" />
            Aspect Ratio
          </label>
          <div className="grid grid-cols-2 gap-2">
            {ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio.value}
                onClick={() => setAspectRatio(ratio.value)}
                disabled={isGenerating}
                className={`p-2.5 rounded-lg text-xs font-medium border transition-all ${
                  aspectRatio === ratio.value
                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                    : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {ratio.icon} {ratio.label}
              </button>
            ))}
          </div>
        </div>

        {/* Resolution */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-white/50">
            Resolution
          </label>
          <div className="grid grid-cols-2 gap-2">
            {RESOLUTIONS.map((res) => (
              <button
                key={res.value}
                onClick={() => setResolution(res.value)}
                disabled={isGenerating}
                className={`p-2.5 rounded-lg text-xs font-medium border transition-all ${
                  resolution === res.value
                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                    : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {res.label}
              </button>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-white/50 flex items-center gap-2">
            <Clock className="h-3.5 w-3.5" />
            Duration
          </label>
          <div className="grid grid-cols-3 gap-2">
            {DURATIONS.map((dur) => (
              <button
                key={dur.value}
                onClick={() => setDuration(dur.value)}
                disabled={isGenerating}
                className={`p-2.5 rounded-lg text-xs font-medium border transition-all ${
                  duration === dur.value
                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                    : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {dur.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Negative Prompt (collapsible) */}
      <div className="border border-white/10 rounded-xl overflow-hidden">
        <button
          onClick={() => setShowNegativePrompt(!showNegativePrompt)}
          className="w-full p-3 flex items-center justify-between text-xs font-medium text-white/50 hover:text-white/70 hover:bg-white/5 transition-all"
        >
          <span>Negative Prompt (optional)</span>
          {showNegativePrompt ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
        {showNegativePrompt && (
          <div className="px-3 pb-3">
            <textarea
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              placeholder="Describe what you don't want in the video... e.g. cartoon, low quality, blurry, text overlays"
              className="w-full min-h-[60px] p-3 rounded-lg bg-white/5 border border-white/10 text-white text-xs placeholder-white/30 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              disabled={isGenerating}
            />
          </div>
        )}
      </div>

      {/* Generate Button */}
      <Button
        onClick={handleGenerate}
        disabled={!prompt.trim() || isGenerating}
        className="w-full gap-2 bg-linear-to-r from-cyan-700 to-cyan-500 hover:from-cyan-800 hover:to-cyan-600 text-white font-medium py-5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Generating Video...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Generate Video
          </>
        )}
      </Button>

      {/* Info Box */}
      <div className="rounded-xl bg-white/5 border border-white/10 p-3">
        <p className="text-xs text-white/40 leading-relaxed">
          <span className="text-white/60 font-medium">
            Powered by Google Veo 3.1
          </span>
          {' · '}
          Generates high-fidelity video with native audio. Generation typically
          takes 1-6 minutes. Videos include a SynthID watermark.
        </p>
      </div>
    </div>
  );
}
