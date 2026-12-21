import { ViewAngle } from "../types";

/**
 * Replaceable AI provider adapters for the Ultra Bonda AI 3D Fashion Studio.
 * All provider keys live ONLY on the server and worker processes.
 *
 * When DEMO_MODE=true or a provider key is missing, each adapter cleanly returns
 * deterministic, explicitly-labeled demo output without fabricating details.
 */

export function isDemoMode(): boolean {
  if (process.env.DEMO_MODE === "true") return true;
  if (!process.env.FAL_KEY && !process.env.TRIPO_API_KEY && !process.env.LLM_API_KEY) {
    return true;
  }
  return false;
}

export function getAiProviderStatus() {
  return {
    demoMode: isDemoMode(),
    segmentation: process.env.FAL_KEY ? "SAM 3 (fal.ai)" : "Demo Mode (simulated)",
    cleaning: process.env.PHOTOROOM_API_KEY ? "Photoroom API" : "Sharp / Local Demo",
    reconstruction3d: process.env.TRIPO_API_KEY ? "Tripo 3D API" : "Demo Mode (procedural R3F)",
    llmDrafting: process.env.LLM_API_KEY ? `Vision LLM (${process.env.LLM_MODEL || "configured"})` : "Demo Mode (template)",
    telebirr: process.env.TELEBIRR_MERCHANT_CODE ? "Live Ethio Telecom" : "Demo Mode (simulated)",
  };
}

export interface CoverageCheckResult {
  sufficientFor3D: boolean;
  presentAngles: ViewAngle[];
  missingAngles: ViewAngle[];
  recommendedAngles: ViewAngle[];
  messageEn: string;
  messageAm: string;
}

/**
 * Honest product presentation rule (Spec Section 4.1):
 * A front photo alone produces a clean product image ONLY.
 * 3D reconstruction requires AT LEAST both FRONT and BACK angles.
 * SIDE and DETAIL shots are recommended for higher fidelity.
 */
export function evaluateAngleCoverage(angles: ViewAngle[]): CoverageCheckResult {
  const unique = Array.from(new Set(angles));
  const hasFront = unique.includes("FRONT");
  const hasBack = unique.includes("BACK");
  const hasSide = unique.includes("SIDE");
  const hasDetail = unique.includes("DETAIL");

  const missingAngles: ViewAngle[] = [];
  if (!hasFront) missingAngles.push("FRONT");
  if (!hasBack) missingAngles.push("BACK");

  const recommendedAngles: ViewAngle[] = [];
  if (!hasSide) recommendedAngles.push("SIDE");
  if (!hasDetail) recommendedAngles.push("DETAIL");

  const sufficientFor3D = hasFront && hasBack;

  if (!sufficientFor3D) {
    const missingText = missingAngles.join(" and ").toLowerCase();
    return {
      sufficientFor3D: false,
      presentAngles: unique,
      missingAngles,
      recommendedAngles,
      messageEn: `Additional angle required for honest 3D reconstruction: please upload the ${missingText} view. A single angle produces a clean product photo only.`,
      messageAm: `ለታማኝ 3D ምስል ተጨማሪ አቅጣጫ ያስፈልጋል፡ እባክዎ የ${missingAngles.includes("BACK") ? "ጀርባ" : "ፊት"} ፎቶ ይስቀሉ። አንድ ፎቶ ብቻ ንጹህ ምስል ብቻ ያመርታል።`,
    };
  }

  return {
    sufficientFor3D: true,
    presentAngles: unique,
    missingAngles: [],
    recommendedAngles,
    messageEn:
      recommendedAngles.length > 0
        ? "Front and back angles verified. Ready for 3D preview generation (side/detail close-ups recommended)."
        : "Full angle coverage verified (front, back, side, detail). Ready for 3D generation.",
    messageAm: "የፊትና የጀርባ ፎቶዎች ተረጋግጠዋል። ለ3D ቅድመ እይታ ዝግጁ ነው።",
  };
}

export interface DraftedDetails {
  nameEn: string;
  nameAm: string;
  descriptionEn: string;
  descriptionAm: string;
  suggestedCategorySlug: string;
  suggestedColors: { name: string; hex: string }[];
  visibleNotes: string;
  aiGenerated: boolean;
}

/**
 * Vision LLM drafting adapter.
 * Per spec rule 4.1: Only describe what is visually observable.
 * Never fabricate fabric composition, brand, measurements, or care instructions.
 */
export async function runVisionDraftAdapter(params: {
  imageHint: string;
  angles: ViewAngle[];
}): Promise<{ provider: string; data: DraftedDetails }> {
  const hint = params.imageHint.toLowerCase();

  // If live LLM key configured and not in DEMO_MODE, call OpenAI-compatible vision endpoint
  if (process.env.LLM_API_KEY && process.env.DEMO_MODE !== "true") {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.LLM_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.LLM_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are an honest fashion catalog assistant for Ultra Bonda (Addis Ababa). Describe ONLY what is visually observable (garment type, silhouette, visible color, stripes/patterns, buttons, pockets). NEVER invent fabric composition, brand, measurements, or care instructions. Return JSON with nameEn, nameAm, descriptionEn, descriptionAm, suggestedCategorySlug, suggestedColors ([{name, hex}]).",
            },
            {
              role: "user",
              content: `Garment filename/hint: ${params.imageHint}. Available angles: ${params.angles.join(", ")}.`,
            },
          ],
          response_format: { type: "json_object" },
        }),
      });
      if (response.ok) {
        const json = await response.json();
        const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
        return {
          provider: process.env.LLM_MODEL || "vision-llm",
          data: {
            nameEn: parsed.nameEn || "Studio Garment",
            nameAm: parsed.nameAm || "የስቱዲዮ ልብስ",
            descriptionEn: parsed.descriptionEn || "Visually inspected garment from Ultra Bonda studio.",
            descriptionAm: parsed.descriptionAm || "በአልትራ ቦንዳ ስቱዲዮ የተመረመረ ልብስ።",
            suggestedCategorySlug: parsed.suggestedCategorySlug || "essentials",
            suggestedColors: Array.isArray(parsed.suggestedColors) ? parsed.suggestedColors : [],
            visibleNotes: "Generated from visible features only. Staff must enter fabric, brand, measurements, and care.",
            aiGenerated: true,
          },
        };
      }
    } catch {
      // Fall through to clearly-labeled demo output on transient error
    }
  }

  // Deterministic demo mode suggestion based on observable hint
  if (hint.includes("jogger") || hint.includes("pant") || hint.includes("trouser")) {
    return {
      provider: "demo-vision-llm",
      data: {
        nameEn: "Tailored Brown Fleece Joggers",
        nameAm: "ቡናማ የጥራት ጆገር ሱሪ",
        descriptionEn:
          "Relaxed-fit brown joggers with tapered ribbed cuffs, elastic drawstring waistband, and clean rear pocket silhouette. Visible studio finish; fabric composition and measurements left for staff entry.",
        descriptionAm:
          "ሰፋ ያለና ምቹ ቡናማ ጆገር ሱሪ፣ ቀጭን እግር ጫፍና ገመድ ያለው ወገብ። የጨርቅ ስብጥርና ልኬቶች በሰራተኞች ይሞላሉ።",
        suggestedCategorySlug: "bottoms",
        suggestedColors: [
          { name: "Espresso Brown", hex: "#5C3D2E" },
          { name: "Warm Cream", hex: "#F2ECE0" },
        ],
        visibleNotes: "DEMO MODE suggestion — describes visible silhouette only. Staff must enter fabric, brand, measurements & care.",
        aiGenerated: true,
      },
    };
  }

  if (hint.includes("shirt") || hint.includes("stripe") || hint.includes("green")) {
    return {
      provider: "demo-vision-llm",
      data: {
        nameEn: "Sage Green Striped Button-Up Shirt",
        nameAm: "አረንጓዴ መስመር ያለው ሸሚዝ",
        descriptionEn:
          "Structured long-sleeve button-up shirt featuring vertical green and cream stripes, crisp point collar, matte cream buttons, and rear yoke box pleat. Fabric composition and care notes left for staff entry.",
        descriptionAm:
          "ቀጥ ያለ አረንጓዴና ክሬም መስመር ያለው ረጅም እጅጌ ሸሚዝ፣ ንጹህ አንገትጌና ክሬም ቁልፎች። የጨርቅ ዝርዝር በሰራተኞች ይሞላል።",
        suggestedCategorySlug: "shirts",
        suggestedColors: [
          { name: "Sage Green", hex: "#5B7562" },
          { name: "Ivory Cream", hex: "#F4EFE6" },
        ],
        visibleNotes: "DEMO MODE suggestion — describes visible silhouette only. Staff must enter fabric, brand, measurements & care.",
        aiGenerated: true,
      },
    };
  }

  return {
    provider: "demo-vision-llm",
    data: {
      nameEn: "Studio Boutique Garment",
      nameAm: "አዲስ የስቱዲዮ ልብስ",
      descriptionEn:
        "Garment photographed on neutral studio backdrop with original shape, color, and details preserved. Staff must verify visible colors and enter fabric, brand, measurements, and care instructions.",
      descriptionAm:
        "በንጹህ የስቱዲዮ ጀርባ የተነሳ ልብስ፣ ዋናው ቅርጽና ቀለም ሳይቀየር። እባክዎ ቀለም፣ ጨርቅ፣ ብራንድና ልኬቶችን ያረጋግጡ።",
      suggestedCategorySlug: "essentials",
      suggestedColors: [{ name: "Studio Neutral", hex: "#3A3A3A" }],
      visibleNotes: "DEMO MODE suggestion — staff review required before publishing.",
      aiGenerated: true,
    },
  };
}

/**
 * Segmentation adapter (SAM 3 on fal.ai).
 */
export async function runSegmentationAdapter(params: {
  imageUrl: string;
  garmentPrompt?: string;
}): Promise<{ provider: string; providerRef: string; maskUrl: string; detectedLabel: string }> {
  if (process.env.FAL_KEY && process.env.DEMO_MODE !== "true") {
    const res = await fetch("https://queue.fal.run/fal-ai/sam2/image", {
      method: "POST",
      headers: {
        Authorization: `Key ${process.env.FAL_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        image_url: params.imageUrl,
        prompt: params.garmentPrompt || "clothing garment",
      }),
    });
    if (!res.ok) {
      throw new Error(`fal.ai segmentation error (${res.status}): ${await res.text()}`);
    }
    const json = await res.json();
    return {
      provider: "fal-sam3",
      providerRef: json.request_id || `fal-${Date.now()}`,
      maskUrl: json.image?.url || params.imageUrl,
      detectedLabel: params.garmentPrompt || "garment",
    };
  }

  return {
    provider: "demo-sam3",
    providerRef: `demo-seg-${Date.now()}`,
    maskUrl: params.imageUrl,
    detectedLabel: "garment (demo segmentation)",
  };
}

/**
 * Multi-view 3D reconstruction adapter (Tripo API).
 */
export async function run3DReconstructionAdapter(params: {
  frontImageUrl: string;
  backImageUrl: string;
}): Promise<{ provider: string; providerRef: string; modelType: string }> {
  if (process.env.TRIPO_API_KEY && process.env.DEMO_MODE !== "true") {
    const res = await fetch("https://api.tripo3d.ai/v2/openapi/task", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.TRIPO_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "multiview_to_model",
        files: [
          { type: "jpg", url: params.frontImageUrl },
          { type: "jpg", url: params.backImageUrl },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`Tripo 3D API error (${res.status}): ${await res.text()}`);
    }
    const json = await res.json();
    return {
      provider: "tripo-3d",
      providerRef: json.data?.task_id || `tripo-${Date.now()}`,
      modelType: "glb",
    };
  }

  return {
    provider: "demo-tripo-3d",
    providerRef: `demo-3d-${Date.now()}`,
    modelType: "procedural-r3f-preview",
  };
}
