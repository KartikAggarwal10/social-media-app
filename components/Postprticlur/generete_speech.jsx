"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export default function GenerateSpeech({ text }) {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState("");
  const audioRef = useRef(null);
  const objectUrlRef = useRef(null);
  const requestRef = useRef(null);

  const clearAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute("src");
      audioRef.current = null;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  function stopPlayback() {
    clearAudio();
    setIsPlaying(false);
  }

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
      clearAudio();
    };
  }, [clearAudio]);

  async function handleListen() {
    const textContainer = document.createElement("div");
    textContainer.innerHTML = text || "";
    const readableText = textContainer.textContent?.trim();

    if (!readableText) {
      setError("This post has no text to read.");
      return;
    }

    requestRef.current?.abort();
    clearAudio();
    setError("");
    setIsLoading(true);

    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const response = await fetch("/api/genertespeech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dt: readableText }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Speech generation failed.");
      }

      const audioUrl = URL.createObjectURL(await response.blob());
      objectUrlRef.current = audioUrl;

      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.addEventListener("ended", () => {
        clearAudio();
        setIsPlaying(false);
      }, { once: true });
      audio.addEventListener("error", () => {
        clearAudio();
        setIsPlaying(false);
        setError("Audio playback failed.");
      }, { once: true });

      await audio.play();
      setIsPlaying(true);
    } catch (requestError) {
      if (requestRef.current === controller) {
        clearAudio();
      }

      if (requestError.name !== "AbortError") {
        setError(requestError.message || "Unable to play this post.");
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setIsLoading(false);
      }
    }
  }

  function handleStop() {
    requestRef.current?.abort();
    requestRef.current = null;
    setIsLoading(false);
    stopPlayback();
  }

  return (
    <div className="pc-speech">
      <button
        className="pc-speech-button"
        type="button"
        onClick={isPlaying || isLoading ? handleStop : handleListen}
      >
        {isLoading ? "Cancel audio" : isPlaying ? "Stop listening" : "Listen to post"}
      </button>
      {error && <p className="pc-speech-error" role="status">{error}</p>}
    </div>
  );
}
