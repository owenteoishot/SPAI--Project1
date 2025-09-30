import React, { useEffect, useRef } from "react";

/**
 * PoseOverlay
 *
 * Draws pose landmarks and skeleton on a canvas that overlays the video element.
 *
 * Props:
 * - video: HTMLVideoElement | null - source video to match sizing
 * - keypoints: number[] | null - flattened [x,y,score,...] in normalized [0..1] coordinates
 *
 * This component is intentionally simple so the backend team can rely on a predictable
 * overlay format. It does not perform pose detection — only rendering.
 */

type Props = {
  video: HTMLVideoElement | null;
  keypoints: number[] | null;
};

const CONNECTIONS = [
  // A minimal skeleton set (pairs of landmark indices) for drawing lines.
  // These indices match MediaPipe Pose 33-landmark ordering.
  [11, 13], // left shoulder -> left elbow
  [13, 15], // left elbow -> left wrist
  [12, 14], // right shoulder -> right elbow
  [14, 16], // right elbow -> right wrist
  [11, 12], // shoulders
  [23, 24], // hips
  [11, 23], // left shoulder -> left hip
  [12, 24], // right shoulder -> right hip
  [23, 25], // left hip -> left knee
  [24, 26], // right hip -> right knee
  [25, 27], // left knee -> left ankle
  [26, 28], // right knee -> right ankle
];

export default function PoseOverlay({ video, keypoints }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Resize canvas to match video element size
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !video) return;
    const updateSize = () => {
      canvas.width = video.videoWidth || video.clientWidth || 640;
      canvas.height = video.videoHeight || video.clientHeight || 480;
      canvas.style.width = `${canvas.width}px`;
      canvas.style.height = `${canvas.height}px`;
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(video);
    return () => ro.disconnect();
  }, [video]);

  // Draw landmarks and skeleton whenever keypoints change
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Clear overlay
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!keypoints || keypoints.length === 0) return;

    const n = keypoints.length / 3; // [x,y,score] per landmark
    const pts: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < n; i++) {
      const x = keypoints[i * 3 + 0];
      const y = keypoints[i * 3 + 1];
      const s = keypoints[i * 3 + 2];
      pts.push({ x: x * canvas.width, y: y * canvas.height, s });
    }

    // Draw skeleton connections
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(11,114,133,0.9)"; // teal stroke
    for (const [a, b] of CONNECTIONS) {
      if (a < pts.length && b < pts.length) {
        const pa = pts[a];
        const pb = pts[b];
        if (pa.s > 0.2 && pb.s > 0.2) {
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
      }
    }

    // Draw keypoints
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.s < 0.2) continue;
      const radius = 4;
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.arc(p.x, p.y, radius + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "rgba(11,114,133,1)";
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [keypoints]);

  return (
    <canvas
      ref={canvasRef}
      className="pose-overlay"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        pointerEvents: "none",
      }}
    />
  );
}
