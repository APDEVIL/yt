"use client";

import { usePlayer } from "@/hooks/use-player";
import { formatDuration } from "@/server/lib/utils";
import { cn } from "@/lib/utils";
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Settings,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Slider } from "@/components/ui/slider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Props {
  src: string;
  poster?: string;
  resumeAt?: number;
  onProgress?: (seconds: number, duration: number) => void;
  className?: string;
  autoPlay?: boolean;
}

export function VideoPlayer({
  src,
  poster,
  resumeAt = 0,
  onProgress,
  className,
  autoPlay = false,
}: Props) {
  const { videoRef, containerRef, state, actions, RATES } = usePlayer(resumeAt);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const progressSaveTimer = useRef<ReturnType<typeof setInterval>>(undefined);

  // ── Auto-hide controls ─────────────────────────────────────────────────────
  const showControls = () => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (state.playing) {
      hideTimer.current = setTimeout(() => setControlsVisible(false), 2500);
    }
  };

  useEffect(() => {
    if (!state.playing) {
      setControlsVisible(true);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    }
  }, [state.playing]);

  // ── Save progress every 10s ────────────────────────────────────────────────
  useEffect(() => {
    if (!onProgress) return;
    progressSaveTimer.current = setInterval(() => {
      if (state.currentTime > 0 && state.duration > 0) {
        onProgress(state.currentTime, state.duration);
      }
    }, 10_000);
    return () => clearInterval(progressSaveTimer.current);
  }, [state.currentTime, state.duration, onProgress]);

  const progressPercent = state.duration
    ? (state.currentTime / state.duration) * 100
    : 0;
  const bufferedPercent = state.duration
    ? (state.buffered / state.duration) * 100
    : 0;

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative w-full overflow-hidden rounded-xl bg-black",
        state.fullscreen && "rounded-none",
        className,
      )}
      onMouseMove={showControls}
      onMouseLeave={() => state.playing && setControlsVisible(false)}
      onClick={actions.togglePlay}
    >
      {/* Video element */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        className="aspect-video w-full"
        playsInline
        preload="metadata"
        onClick={(e) => e.stopPropagation()}
      />

      {/* Buffering spinner */}
      {state.waiting && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="h-12 w-12 rounded-full border-4 border-white/20 border-t-white animate-spin" />
        </div>
      )}

      {/* Play/Pause center feedback */}
      {!state.waiting && (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-150",
            controlsVisible ? "opacity-0" : "opacity-0",
          )}
        >
          {state.playing ? (
            <Play className="h-16 w-16 fill-white text-white opacity-0" />
          ) : (
            <Pause className="h-16 w-16 fill-white text-white opacity-80" />
          )}
        </div>
      )}

      {/* Controls overlay */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-4 pt-10 pb-3 transition-opacity duration-200",
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress bar */}
        <div className="relative mb-3 h-1 w-full cursor-pointer rounded-full bg-white/20">
          {/* Buffered */}
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white/30 transition-all"
            style={{ width: `${bufferedPercent}%` }}
          />
          {/* Played */}
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white transition-all"
            style={{ width: `${progressPercent}%` }}
          />
          {/* Clickable area */}
          <input
            type="range"
            min={0}
            max={state.duration || 100}
            value={state.currentTime}
            step={0.1}
            onChange={(e) => actions.seek(Number(e.target.value))}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Seek"
          />
          {/* Thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-white shadow-md -translate-x-1/2 transition-all"
            style={{ left: `${progressPercent}%` }}
          />
        </div>

        {/* Controls row */}
        <div className="flex items-center gap-3">
          {/* Play/Pause */}
          <button
            onClick={actions.togglePlay}
            className="text-white hover:text-white/80 transition-colors"
            aria-label={state.playing ? "Pause" : "Play"}
          >
            {state.playing ? (
              <Pause className="h-5 w-5 fill-white" />
            ) : (
              <Play className="h-5 w-5 fill-white" />
            )}
          </button>

          {/* Volume */}
          <div className="flex items-center gap-1.5 group/vol">
            <button
              onClick={actions.toggleMute}
              className="text-white hover:text-white/80 transition-colors"
              aria-label={state.muted ? "Unmute" : "Mute"}
            >
              {state.muted || state.volume === 0 ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </button>
            <div className="w-0 overflow-hidden transition-all duration-200 group-hover/vol:w-20">
              <Slider
                min={0}
                max={1}
                step={0.01}
                value={[state.muted ? 0 : state.volume]}
                onValueChange={([v]) => actions.setVolume(v!)}
                className="h-1"
                aria-label="Volume"
              />
            </div>
          </div>

          {/* Time */}
          <span className="text-xs tabular-nums text-white/90 select-none">
            {formatDuration(state.currentTime)}
            <span className="text-white/50"> / </span>
            {formatDuration(state.duration)}
          </span>

          <div className="ml-auto flex items-center gap-2">
            {/* Playback speed */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-white hover:bg-white/10 transition-colors">
                  <Settings className="h-3.5 w-3.5" />
                  {state.playbackRate}×
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                <DropdownMenuLabel className="text-xs">Playback speed</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {RATES.map((r) => (
                  <DropdownMenuItem
                    key={r}
                    onClick={() => actions.setRate(r)}
                    className={cn(
                      "text-xs",
                      state.playbackRate === r && "font-semibold",
                    )}
                  >
                    {r === 1 ? "Normal" : `${r}×`}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Fullscreen */}
            <button
              onClick={() => void actions.toggleFullscreen()}
              className="text-white hover:text-white/80 transition-colors"
              aria-label={state.fullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {state.fullscreen ? (
                <Minimize className="h-5 w-5" />
              ) : (
                <Maximize className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}