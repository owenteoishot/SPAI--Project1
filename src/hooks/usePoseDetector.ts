import { useEffect } from "react";
import { PoseFrame } from "../adapters/poseAdapter";

/**
 * usePoseDetector (disabled)
 *
 * Replaced the real MediaPipe loader with a disabled stub to remove any local model/inference.
 * This hook preserves the same signature so the app can run without pose detection.
 *
 * - Returns no keypoints and a status of "disabled".
 * - Accepts opts.onResults but does not invoke it.
 * - DELETEABLE: when you later add a real model, restore or replace this implementation.
 */

type UsePoseReturn = {
  keypoints: number[] | null;
  status: string;
};

export default function usePoseDetector(
  _videoElem: HTMLVideoElement | null,
  _opts?: { onResults?: (frame: PoseFrame) => void }
): UsePoseReturn {
  useEffect(() => {
    // Warn once in dev that pose detection is disabled
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.warn("usePoseDetector: pose detection disabled (stubbed)");
    }
  }, []);

  return { keypoints: null, status: "disabled" };
}
