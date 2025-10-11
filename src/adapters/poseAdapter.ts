/**
 * Pose Adapter interface and inert implementations (inference disabled)
 *
 * This file has been updated to remove any live inference, network predictions, or
 * auto-scoring behavior. Adapters now act as no-ops while preserving types and the
 * adapter surface so the app can run UI-only flows.
 *
 * When re-enabling model inference, replace these implementations with connectors
 * to your model server or local inference code.
 */

export type PoseFrame = {
  timestamp: number;
  keypoints: number[]; // flattened [x,y,score, ...]
  sessionId?: string | null;
};

export type Prediction = {
  type: "prediction";
  label: string;
  confidence: number;
  timestamp?: number;
  [k: string]: any;
};

export type PredictionCallback = (p: Prediction) => void;

export interface PoseAdapter {
  name: string;
  start?: () => Promise<void> | void;
  stop?: () => Promise<void> | void;
  handlePoseFrame: (frame: PoseFrame) => void;
  onPrediction: (cb: PredictionCallback) => () => void;
}

export class LocalPoseAdapter implements PoseAdapter {
  name = "local";
  constructor(_opts?: { enableHeuristic?: boolean }) {}
  start() {}
  stop() {}
  handlePoseFrame(_frame: PoseFrame) {
    // intentionally noop
  }
  onPrediction(_cb: PredictionCallback) {
    return () => {};
  }
}

export class ServerPoseAdapter implements PoseAdapter {
  name = "server";
  private restUrl?: string;
  private wsUrl?: string;
  constructor(opts: { restUrl?: string; wsUrl?: string } = {}) {
    this.restUrl = opts.restUrl;
    this.wsUrl = opts.wsUrl;
  }
  async start() {}
  stop() {}
  handlePoseFrame(_frame: PoseFrame) {
    // intentionally noop
  }
  onPrediction(_cb: PredictionCallback) {
    return () => {};
  }
}