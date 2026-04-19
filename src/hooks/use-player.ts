"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface PlayerState {
  playing: boolean;
  muted: boolean;
  volume: number;          // 0–1
  currentTime: number;     // seconds
  duration: number;        // seconds
  buffered: number;        // seconds
  fullscreen: boolean;
  playbackRate: number;
  waiting: boolean;        // buffering spinner
}

const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function usePlayer(resumeAt = 0) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [state, setState] = useState<PlayerState>({
    playing: false,
    muted: false,
    volume: 1,
    currentTime: resumeAt,
    duration: 0,
    buffered: 0,
    fullscreen: false,
    playbackRate: 1,
    waiting: false,
  });

  // ── Sync helpers ──────────────────────────────────────────────────────────
  const sync = useCallback((patch: Partial<PlayerState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  // ── Actions ───────────────────────────────────────────────────────────────
  const play = useCallback(() => {
    void videoRef.current?.play();
  }, []);

  const pause = useCallback(() => {
    videoRef.current?.pause();
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.paused ? void v.play() : v.pause();
  }, []);

  const seek = useCallback((seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(seconds, v.duration));
  }, []);

  const seekByDelta = useCallback((delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.currentTime + delta, v.duration));
  }, []);

  const setVolume = useCallback((vol: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(1, vol));
    v.volume = clamped;
    v.muted = clamped === 0;
    sync({ volume: clamped, muted: clamped === 0 });
  }, [sync]);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    sync({ muted: v.muted });
  }, [sync]);

  const setRate = useCallback((rate: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = rate;
    sync({ playbackRate: rate });
  }, [sync]);

  const cycleRate = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const idx = RATES.indexOf(v.playbackRate);
    const next = RATES[(idx + 1) % RATES.length]!;
    v.playbackRate = next;
    sync({ playbackRate: next });
  }, [sync]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  }, []);

  // ── Native event listeners ─────────────────────────────────────────────────
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    // Set resume position
    if (resumeAt > 0) v.currentTime = resumeAt;

    const onPlay = () => sync({ playing: true });
    const onPause = () => sync({ playing: false });
    const onWaiting = () => sync({ waiting: true });
    const onCanPlay = () => sync({ waiting: false });
    const onTimeUpdate = () => {
      const buf = v.buffered.length > 0 ? v.buffered.end(v.buffered.length - 1) : 0;
      sync({ currentTime: v.currentTime, buffered: buf });
    };
    const onDurationChange = () => sync({ duration: v.duration });
    const onVolumeChange = () => sync({ volume: v.volume, muted: v.muted });
    const onRateChange = () => sync({ playbackRate: v.playbackRate });
    const onFullscreenChange = () =>
      sync({ fullscreen: !!document.fullscreenElement });

    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("canplay", onCanPlay);
    v.addEventListener("timeupdate", onTimeUpdate);
    v.addEventListener("durationchange", onDurationChange);
    v.addEventListener("volumechange", onVolumeChange);
    v.addEventListener("ratechange", onRateChange);
    document.addEventListener("fullscreenchange", onFullscreenChange);

    return () => {
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("canplay", onCanPlay);
      v.removeEventListener("timeupdate", onTimeUpdate);
      v.removeEventListener("durationchange", onDurationChange);
      v.removeEventListener("volumechange", onVolumeChange);
      v.removeEventListener("ratechange", onRateChange);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [resumeAt, sync]);

  // ── Keyboard shortcuts (when player container is focused) ─────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowRight":
          e.preventDefault();
          seekByDelta(5);
          break;
        case "ArrowLeft":
          e.preventDefault();
          seekByDelta(-5);
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(state.volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(state.volume - 0.1);
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          void toggleFullscreen();
          break;
        case ",":
          setRate(Math.max(0.25, state.playbackRate - 0.25));
          break;
        case ".":
          setRate(Math.min(2, state.playbackRate + 0.25));
          break;
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    togglePlay,
    seekByDelta,
    setVolume,
    toggleMute,
    toggleFullscreen,
    setRate,
    state.volume,
    state.playbackRate,
  ]);

  return {
    videoRef,
    containerRef,
    state,
    actions: {
      play,
      pause,
      togglePlay,
      seek,
      seekByDelta,
      setVolume,
      toggleMute,
      setRate,
      cycleRate,
      toggleFullscreen,
    },
    RATES,
  };
}