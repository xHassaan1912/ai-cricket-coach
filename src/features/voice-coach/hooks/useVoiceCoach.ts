"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LIVE_COOLDOWN_MS = 4200;

export function useVoiceCoach() {
  const [enabled, setEnabled] = useState<boolean>(true);
  const [supported, setSupported] = useState<boolean>(false);
  const enabledRef = useRef<boolean>(true);
  const lastSpokenAtRef = useRef<number>(0);
  const lastPhraseRef = useRef<string>("");

  useEffect(() => {
    setSupported(
      typeof window !== "undefined" && "speechSynthesis" in window,
    );
  }, []);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [enabled]);

  const speakPriority = useCallback((text: string) => {
    if (!enabledRef.current) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.rate = 1.08;
    utterance.pitch = 1.0;
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
    lastSpokenAtRef.current = Date.now();
    lastPhraseRef.current = trimmed;
  }, []);

  const speakLiveCue = useCallback((text: string) => {
    if (!enabledRef.current) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const now = Date.now();
    if (now - lastSpokenAtRef.current < LIVE_COOLDOWN_MS) {
      return;
    }
    if (
      trimmed === lastPhraseRef.current &&
      now - lastSpokenAtRef.current < LIVE_COOLDOWN_MS * 2.5
    ) {
      return;
    }

    if (window.speechSynthesis.speaking) {
      return;
    }

    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.rate = 1.04;
    utterance.pitch = 1.0;
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
    lastSpokenAtRef.current = now;
    lastPhraseRef.current = trimmed;
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    enabled,
    setEnabled,
    supported,
    speakPriority,
    speakLiveCue,
  };
}
