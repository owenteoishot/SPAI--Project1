import { useEffect, useRef, useState } from "react";

/**
 * usePoseDetector
 *
 * Lightweight hook that loads MediaPipe Pose from the CDN at runtime (no npm package required).
 * This avoids needing an installed `@mediapipe/pose` package and works in the browser under Vite.
 *
 * Behavior:
 * - Dynamically imports the ESM bundle from jsDelivr
 * - Initializes a Pose instance and calls pose.send({ image: videoElem }) on each animation frame
 * - Returns flattened keypoints: [x,y,score, x,y,score, ...] (normalized 0..1)
 *
 * Notes:
 * - Using a dynamic import URL means the module is fetched from the CDN at runtime.
 * - For offline or locked environments, switch to an installed package and import types accordingly.
 */

type UsePoseReturn = {
  keypoints: number[] | null;
  status: string;
};

export default function usePoseDetector(
  videoElem: HTMLVideoElement | null
): UsePoseReturn {
  const [keypoints, setKeypoints] = useState<number[] | null>(null);
  const [status, setStatus] = useState<string>("idle");
  const poseRef = useRef<any | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;

    // Dynamically load the MediaPipe Pose ESM bundle from jsDelivr.
    // The package exposes a Pose class we can instantiate in the browser.
    const loadAndInit = async () => {
      setStatus("loading_pose");
      try {
        // Import the ESM bundle directly from the CDN.
        // The browser (and Vite dev server) supports full-URL dynamic imports.
        // @ts-ignore: dynamic import from CDN may not have local type declarations
        const mod = await import("https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js");
        const PoseCtor = (mod && (mod as any).Pose) || (mod as any).default || mod;

        // Create Pose instance and set up options. locateFile points the runtime to CDN assets.
        const pose = new PoseCtor({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults((results: any) => {
          if (!mounted) return;
          if (!results || !results.poseLandmarks || results.poseLandmarks.length === 0) {
            setKeypoints(null);
            setStatus("no_pose");
            return;
          }

          // Flatten landmarks to [x,y,score, x,y,score, ...]
          const flattened: number[] = [];
          for (const lm of results.poseLandmarks) {
            const score =
              typeof lm.visibility === "number" ? lm.visibility : (lm.z ? 1 : 1) || 0;
            flattened.push(lm.x ?? 0, lm.y ?? 0, score);
          }

          setKeypoints(flattened);
          setStatus("pose_detected");
        });

        poseRef.current = pose;
        setStatus("ready");
      } catch (err) {
        console.error("usePoseDetector: failed to load MediaPipe Pose", err);
        setStatus("error_loading_pose");
      }
    };

    loadAndInit();

    return () => {
      mounted = false;
      try {
        if (poseRef.current && typeof poseRef.current.close === "function") {
          poseRef.current.close();
        }
      } catch {}
      poseRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!videoElem || !poseRef.current) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setStatus(videoElem ? "initializing" : "waiting_for_video");
      return;
    }

    setStatus("running");
    let mounted = true;

    const loop = async () => {
      try {
        if (!mounted) return;
        const pose = poseRef.current;
        // Send the current video frame to MediaPipe
        await pose.send({ image: videoElem });
      } catch (err) {
        console.warn("usePoseDetector: pose.send error", err);
        setStatus("error");
      } finally {
        if (!mounted) return;
        rafRef.current = requestAnimationFrame(loop);
      }
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      mounted = false;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [videoElem]);

  return { keypoints, status };
}
