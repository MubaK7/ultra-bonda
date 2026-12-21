import { JobStep, JobStatus } from "../types";

/**
 * Job state machine helpers matching Spec Section 4.2:
 * queued -> processing -> succeeded or failed
 * Temporary errors retry up to 3 times with exponential backoff.
 * A retry restarts strictly from the failed step so completed paid steps are never repeated.
 */

export const PIPELINE_STEPS: JobStep[] = [
  "VALIDATE",
  "DETECT_SEGMENT",
  "CLEAN_IMAGE",
  "CHECK_COVERAGE",
  "RECONSTRUCT_3D",
  "RENDER_VIDEO_360",
  "DRAFT_DETAILS",
];

export const STEP_LABELS: Record<JobStep, { en: string; am: string; description: string }> = {
  VALIDATE: {
    en: "Validate Photos",
    am: "ፎቶዎችን አረጋግጥ",
    description: "Check file type, size, sharpness, and lighting",
  },
  DETECT_SEGMENT: {
    en: "Detect & Segment Garment",
    am: "ልብሱን ለይ እና ቁረጥ",
    description: "SAM 3 garment mask; removes background, hands, and mannequin",
  },
  CLEAN_IMAGE: {
    en: "Clean Studio Image",
    am: "ንጹህ የስቱዲዮ ምስል",
    description: "Preserves original pixels on a neutral warm cream backdrop",
  },
  CHECK_COVERAGE: {
    en: "Verify Angle Coverage",
    am: "የአቅጣጫ ብዛት አረጋግጥ",
    description: "Requires both front & back before honest 3D reconstruction",
  },
  RECONSTRUCT_3D: {
    en: "Reconstruct 3D Preview",
    am: "3D ቅድመ እይታ ፍጠር",
    description: "Multi-view image-to-3D GLB generation (Tripo / Demo R3F)",
  },
  RENDER_VIDEO_360: {
    en: "Render 360° Studio Video",
    am: "360° ስቱዲዮ ቪዲዮ",
    description: "Studio-lit turntable rotation rendered from the 3D model",
  },
  DRAFT_DETAILS: {
    en: "Draft Bilingual Copy",
    am: "የሁለት ቋንቋ መግለጫ",
    description: "Visible details only in English & Amharic (no fabrication)",
  },
};

const VALID_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  QUEUED: ["PROCESSING", "FAILED"],
  PROCESSING: ["SUCCEEDED", "FAILED"],
  FAILED: ["QUEUED", "PROCESSING"], // Explicit retry
  SUCCEEDED: [], // Never repeat completed paid steps
};

export function canTransitionJobStatus(from: JobStatus, to: JobStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canRetryJob(job: { status: JobStatus; attempts: number; maxAttempts: number }): boolean {
  return job.status === "FAILED" && job.attempts < job.maxAttempts;
}

export function getRetryBackoffMs(attempts: number): number {
  // Exponential backoff: 2s, 4s, 8s
  return Math.min(30000, 1000 * Math.pow(2, Math.max(1, attempts)));
}
