import React, { useEffect, useRef } from "react";

/**
 * Webcam
 *
 * Responsible for:
 * - Requesting camera permission and streaming to a hidden/resizable video element
 * - Exposing the ready HTMLVideoElement to parent via onVideoReady
 *
 * Props:
 * - onVideoReady(video: HTMLVideoElement | null) => void
 *
 * Note: keep the video element in the DOM so MediaPipe / TF.js can read frames from it.
 */

type Props = {
  onVideoReady: (video: HTMLVideoElement | null) => void;
  facingMode?: "user" | "environment";
};

export default function Webcam({ onVideoReady, facingMode = "user" }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let mounted = true;
    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode },
        });
        if (!mounted) return;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          onVideoReady(videoRef.current);
        }
      } catch (err) {
        console.error("Webcam: could not start video", err);
        onVideoReady(null);
      }
    };

    start();

    return () => {
      mounted = false;
      // stop tracks on unmount
      const vid = videoRef.current;
      if (vid && vid.srcObject instanceof MediaStream) {
        vid.srcObject.getTracks().forEach((t) => t.stop());
      }
      onVideoReady(null);
    };
  }, [onVideoReady, facingMode]);

  return (
    <div className="webcam-wrapper" aria-hidden>
      {/* Hidden video used as source for pose detector and overlay drawing.
          We keep it visually small but available for debugging. */}
      <video
        ref={videoRef}
        className="webcam-video"
        playsInline
        muted
        style={{ width: "100%", maxHeight: 480, objectFit: "cover" }}
      />
    </div>
  );
}
