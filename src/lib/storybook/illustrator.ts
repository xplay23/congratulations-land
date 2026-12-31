import fs from "node:fs";
import path from "node:path";
import type OpenAI from "openai";
import { toFile } from "openai";
import sharp from "sharp";
import {
  buildChatModelParams,
  getCmsOpenAIRuntime,
  withOpenAIRetry,
} from "@/lib/openai-client";
import { resolveUploadPath } from "@/lib/storage";
import type { AiCostTracker } from "@/lib/ai-cost";
import {
  DEFAULT_STORYBOOK_PROMPTS,
  getStorybookRuntimeConfig,
  resolveMediumTranslationRule,
  resolveNegativeRules,
  resolveStorybookStyle,
  type StorybookStyleConfig,
} from "./config";
import { createWatermarkedPreviewImage } from "./watermark";
import type {
  LayoutMode,
  StorybookOrderPayload,
  StoryPageItem,
  StoryVisualBible,
} from "@/lib/types";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function renderDemoArt(
  outPath: string,
  layoutMode: LayoutMode | "cover_portrait",
  title: string,
  subtitle: string,
  sceneIndex: number
): Promise<void> {
  const width = layoutMode === "panorama" ? 1536 : 1024;
  const height = layoutMode === "cover_portrait" ? 1536 : 1024;
  const palettes = [
    ["#182848", "#2d4a7c", "#e8b86d"],
    ["#1e2444", "#3b4776", "#f2c17d"],
    ["#132a3e", "#2b5972", "#ffd28a"],
    ["#272042", "#4a3c74", "#f4b976"],
    ["#162d36", "#2a5d62", "#f6d08a"],
    ["#23213d", "#483d73", "#e6b877"],
    ["#192841", "#335480", "#f4cc83"],
  ];
  const [c1, c2, accent] = palettes[sceneIndex % palettes.length];
  const isLeftAir = sceneIndex % 2 === 1;
  const focalX = layoutMode === "panorama" ? (isLeftAir ? width * 0.68 : width * 0.32) : width * 0.5;

  const svg = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c1}" />
          <stop offset="65%" stop-color="${c2}" />
          <stop offset="100%" stop-color="#0f172a" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="45%" r="45%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.45" />
          <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#sky)" />
      <circle cx="${focalX}" cy="${height * 0.42}" r="360" fill="url(#glow)" />
      <!-- Stars -->
      <circle cx="${width * 0.15}" cy="130" r="3" fill="#fff7e2" opacity="0.8"/>
      <circle cx="${width * 0.28}" cy="210" r="2.2" fill="#fff7e2" opacity="0.7"/>
      <circle cx="${width * 0.72}" cy="150" r="3.4" fill="#fff7e2" opacity="0.9"/>
      <circle cx="${width * 0.85}" cy="240" r="2.5" fill="#fff7e2" opacity="0.65"/>
      <circle cx="${width * 0.54}" cy="110" r="2.8" fill="#ffe7b3" opacity="0.85"/>
      <!-- Snowy hills -->
      <path d="M0 780 Q ${width * 0.28} 660, ${width * 0.55} 750 T ${width} 710 L ${width} ${height} L 0 ${height} Z" fill="#1e2d4d" opacity="0.85"/>
      <path d="M0 840 Q ${width * 0.35} 760, ${width * 0.68} 830 T ${width} 790 L ${width} ${height} L 0 ${height} Z" fill="#dbe6f6" opacity="0.92"/>
      <!-- Stylized cottage / lantern silhouette -->
      <rect x="${focalX - 90}" y="530" width="180" height="190" rx="14" fill="#291d2b" />
      <polygon points="${focalX - 110},535 ${focalX},420 ${focalX + 110},535" fill="#3a2835" />
      <rect x="${focalX - 32}" y="585" width="64" height="75" rx="32" fill="${accent}" opacity="0.95" />
      <circle cx="${focalX}" cy="622" r="95" fill="url(#glow)" />
      <!-- Demo badge -->
      <rect x="44" y="${height - 124}" width="${Math.min(width - 88, 620)}" height="80" rx="16" fill="rgba(11,16,32,0.52)" stroke="rgba(232,184,109,0.45)" />
      <text x="68" y="${height - 86}" fill="#f5d8a8" font-family="Georgia, serif" font-size="24" font-weight="bold">${escapeXml(title.slice(0, 48))}</text>
      <text x="68" y="${height - 58}" fill="#cbd5e1" font-family="Georgia, serif" font-size="16">${escapeXml(subtitle.slice(0, 68))}</text>
    </svg>
  `);

  await sharp(svg).png().toFile(outPath);
}

async function saveImageResponseToFile(
  responseData: { b64_json?: string; url?: string } | undefined,
  outPath: string
): Promise<void> {
  if (!responseData) {
    throw new Error("Empty image generation response");
  }
  if (responseData.b64_json) {
    const buf = Buffer.from(responseData.b64_json, "base64");
    await sharp(buf).png().toFile(outPath);
    return;
  }
  if (responseData.url) {
    const res = await fetch(responseData.url);
    if (!res.ok) throw new Error(`Failed downloading image URL: ${res.status}`);
    const arr = Buffer.from(await res.arrayBuffer());
    await sharp(arr).png().toFile(outPath);
    return;
  }
  throw new Error("Image response contained neither b64_json nor url");
}

function isReadableImageFile(filePath?: string | null): filePath is string {
  if (!filePath) return false;
  try {
    return fs.statSync(filePath).size > 256;
  } catch {
    return false;
  }
}

async function toVisionThumbnailDataUrl(
  filePath: string,
  maxDim = 512,
  quality = 80
): Promise<string | null> {
  if (!isReadableImageFile(filePath)) return null;
  try {
    const buf = await sharp(filePath)
      .resize(maxDim, maxDim, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
    return `data:image/jpeg;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

function parseJsonLoose<T>(raw: string): T | null {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

function guessImageMime(filePath: string): { mime: string; ext: string } {
  const lower = path.extname(filePath).toLowerCase();
  if (lower === ".jpg" || lower === ".jpeg") {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  if (lower === ".webp") {
    return { mime: "image/webp", ext: ".webp" };
  }
  return { mime: "image/png", ext: ".png" };
}

function describeStyleRefTraits(styleConfig: StorybookStyleConfig): string {
  switch (styleConfig.mediumPreset) {
    case "3d_animation":
      return "the stylized 3D CGI rendering quality, sculptural facial proportions, sculpted hair strands, specular/rim lighting contrast, and shallow depth of field";
    case "claymation_stopmotion":
      return "the handcrafted matte plasticine clay puppet faces and hands, glossy bead doll eyes, thick fuzzy needle-felted wool and knitted yarn stitches, and real tabletop miniature diorama scale/depth-of-field";
    case "2d_illustration":
    case "custom":
    default:
      return "the exact 2D artistic medium, outline linework weight, shading technique (transparent watercolor washes vs bold dark folk ink-and-gouache vs dry colored-pencil/pastel grain vs flat 2D cel-shading), and surface texture";
  }
}

export function buildIllustrationPrompt(params: {
  scenePrompt: string;
  visualBible: StoryVisualBible;
  styleConfig: StorybookStyleConfig;
  layoutMode: LayoutMode;
  textZone?: "left" | "right";
  isCover?: boolean;
  shotType?: string;
  cameraAngle?: string;
  subjectPoseAndGaze?: string;
  activeEntities?: string[];
  continuityState?: string;
  layoutTopology?: string;
  affectiveCue?: string;
  companionPresent?: boolean;
  companionInForeground?: boolean;
  hasCompanionRef?: boolean;
  hasStyleRef?: boolean;
  styleRefKind?: "book_cover" | "style_card";
}): string {
  const {
    scenePrompt,
    visualBible,
    styleConfig,
    layoutMode,
    textZone,
    isCover,
    shotType,
    cameraAngle,
    subjectPoseAndGaze,
    activeEntities,
    continuityState,
    layoutTopology,
    affectiveCue,
    companionPresent,
    companionInForeground,
    hasCompanionRef,
    hasStyleRef,
    styleRefKind = "book_cover",
  } = params;

  const refRoleLines = [
    "Image 1 (anchor.png) is the CHILD CHARACTER REFERENCE ONLY (preserve facial features, hair color/style, eyewear, and outfit palette — NEVER copy a front-facing studio pose or camera stare).",
  ];
  if (hasCompanionRef) {
    refRoleLines.push(
      "Image 2 (companion_anchor.png) is the COMPANION CHARACTER REFERENCE ONLY (preserve exact species, coat markings/hair, and outfit — NEVER copy its studio pose)."
    );
  }
  if (hasStyleRef) {
    const traits = describeStyleRefTraits(styleConfig);
    if (styleRefKind === "style_card") {
      refRoleLines.push(
        `The FINAL attached image (style_ref) is an ART STYLE & MEDIUM REFERENCE ONLY (strictly match ${traits} — NEVER copy its characters, clothing, animals, season/snow/weather, objects, pose, composition, lighting time-of-day, or background scenery).`
      );
    } else {
      refRoleLines.push(
        `The FINAL attached image (style_ref) is a STYLE & MEDIUM REFERENCE ONLY (strictly match ${traits} and color richness across the book — NEVER copy its pose, composition, framing, props, decorative motifs, lighting time-of-day, or background scenery).`
      );
    }
  }

  const mediumRule = resolveMediumTranslationRule(styleConfig);

  const parts = [
    `Style: ${visualBible.styleLock}. Palette: ${visualBible.paletteLock}.`,
    `Medium execution (mandatory): ${mediumRule}`,
    `REFERENCE ROLES (strict): ${refRoleLines.join(" ")}`,
    `Camera & Depth Staging: ${
      [shotType, cameraAngle, subjectPoseAndGaze].filter(Boolean).join(" | ") ||
      "Natural cinematic storybook framing with clear foreground, midground, and background separation"
    }. Enforce strict depth occlusion (foreground window frames, mullions, arches, and railings remain unbroken in front of exterior/distant backgrounds) and natural 3D perspective (angled sails, flags, and banners align with the vehicle's heading rather than rotating flat toward the viewer).`,
    `Main character: ${visualBible.characterLock}. Outfit: ${visualBible.clothingLock}.`,
  ];

  if (visualBible.companionLock && (isCover || companionPresent !== false)) {
    if (!isCover && companionInForeground === false) {
      parts.push(
        `Companion character (place ONLY at the distant/background spot specified below — never duplicate in foreground): ${visualBible.companionLock}.`
      );
    } else {
      parts.push(`Companion character: ${visualBible.companionLock}.`);
    }
  }
  if (visualBible.recurringToyLock) {
    parts.push(
      `Recurring object lock (consistent across pages): ${visualBible.recurringToyLock}.`
    );
  }
  if (visualBible.keyObjectsLock) {
    parts.push(
      `Recurring story vehicle/object lock (preserve silhouette, parts, and colors across pages in natural 3D perspective): ${visualBible.keyObjectsLock}.`
    );
  }

  const motifOwner = visualBible.motifOwnershipLock?.trim();
  if (motifOwner && motifOwner.toLowerCase() !== "none") {
    parts.push(
      `Motif ownership lock (anti-motif-bleed): decorative embroidery or folk motifs belong STRICTLY to ${motifOwner} and NOWHERE ELSE. Keep all unrelated surfaces and everyday props (sails, watering cans, mugs, robots, boats, tools, furniture) plain, solid, undecorated in the target art medium with clean simple geometry (e.g. a watering can has one rear handle and one front spout).`
    );
  } else {
    parts.push(
      `Prop cleanliness (anti-motif-bleed): keep everyday props and large surfaces (sails, watering cans, mugs, robots, boats, tools) plain, solid, undecorated in the target art medium with clean simple geometry (single handle, single spout) — do not repeat clothing patterns onto props.`
    );
  }

  if (!isCover && activeEntities && activeEntities.length > 0) {
    parts.push(
      `Active entities in this frame (depict ONLY these subjects — do not invent extra recurring characters): ${activeEntities.join(", ")}.`
    );
  }
  if (!isCover && continuityState) {
    parts.push(`Continuity state (time/light/weather/props): ${continuityState}.`);
  }
  if (!isCover && layoutTopology) {
    parts.push(`Spatial layout topology: ${layoutTopology}.`);
  }
  if (!isCover && affectiveCue) {
    parts.push(`Character emotion & expression: ${affectiveCue}.`);
  }

  parts.push(
    `Scene action (keep each character's hands separated on independent objects — no shared two-person hand-offs on one small item): ${scenePrompt}.`
  );

  if (isCover) {
    parts.push(
      "Portrait book cover composition (1024x1536): show the FULL-BODY character(s) standing naturally on a firm foreground path or floor (boots/feet completely visible around 78% down from the top, NEVER buried waist-deep in snow, grass, or water), leaving calm open sky/canopy in the top 18% and calm natural foreground path/shadow in the bottom 20% for book title typography."
    );
  } else if (layoutMode === "panorama") {
    const side = textZone === "right" ? "right third" : "left third";
    parts.push(
      `Wide panoramic landscape illustration (1536x1024). Keep key faces slightly away from the exact horizontal midline and keep the ${side} calm and atmospheric (soft wall, sky, or foliage) so text overlays cleanly without covering characters.`
    );
  }

  const antiRipple = resolveNegativeRules(styleConfig);

  parts.push(
    `CRITICAL RULES: Single continuous seamless full-bleed artwork only. CHILD-SAFE ONLY (warm, gentle, age-appropriate children's illustration). ${antiRipple} NO book fold, NO central crease, NO split screens, NO collage panels, NO borders or frames, NO letters or text inside the image.`
  );

  return parts.join(" ");
}

/**
 * Generates the canonical character anchor portrait (`anchor.png`), grounded in the
 * uploaded EXIF-stripped child photo (if provided) or text attributes (if not).
 */
export async function generateCanonicalAnchor(params: {
  payload: StorybookOrderPayload;
  visualBible: StoryVisualBible;
  cleanDir: string;
  costTracker?: AiCostTracker;
}): Promise<string> {
  const anchorPath = path.join(params.cleanDir, "anchor.png");
  const [{ imageClient: client, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);

  if (!client) {
    await renderDemoArt(
      anchorPath,
      "classic",
      params.payload.childName,
      "Canonical Character Portrait Anchor",
      0
    );
    return anchorPath;
  }

  const imageModel = config.storybookImageModel;
  const quality = config.storybookImageQuality;
  const uploadPath = resolveUploadPath(params.payload.photoUploadId);
  const styleCfg = resolveStorybookStyle(sbConfig, params.payload.artStyle);
  const mediumRule = resolveMediumTranslationRule(styleCfg);
  const negativeRules = resolveNegativeRules(styleCfg);
  const styleCardRefPath =
    config.storybookStyleRefEnabled && isReadableImageFile(styleCfg.previewImagePath)
      ? styleCfg.previewImagePath
      : null;

  const refRoles: string[] = [];
  if (uploadPath) {
    refRoles.push(
      "Image 1 (child-photo.png) is the CHILD IDENTITY REFERENCE ONLY (keep ONLY recognizable hair color/style, eye color, glasses if worn, approximate age, and warm expression; completely discard photo background, camera lighting, and realistic skin pores)."
    );
  }
  if (styleCardRefPath) {
    const imgLabel = uploadPath ? "Image 2 (style_card_ref)" : "The attached image (style_card_ref)";
    refRoles.push(
      `${imgLabel} is an ART STYLE & MEDIUM REFERENCE ONLY (strictly match ${describeStyleRefTraits(styleCfg)} — NEVER copy its person, gender, hair, outfit, animal, season/snow, or background scenery).`
    );
  }

  const anchorPrompt = [
    `Create a warm children's storybook canonical character reference portrait sheet (relaxed waist-up three-quarter portrait on a clean soft neutral backdrop matching the target medium).`,
    `Style: ${params.visualBible.styleLock}.`,
    `Medium execution (mandatory): ${mediumRule}`,
    refRoles.length > 0 ? `REFERENCE ROLES (strict): ${refRoles.join(" ")}` : null,
    `Character (gender=${params.payload.gender}, ageGroup=${params.payload.ageGroup}): ${params.visualBible.characterLock}.`,
    `Outfit: ${params.visualBible.clothingLock}.`,
    uploadPath
      ? "Render the child from the identity photo 100% native to the target art style."
      : "Illustrate a warm expressive child matching the exact hair, eye, age, and glasses attributes.",
    `${negativeRules} No text, no labels, single portrait only.`,
  ]
    .filter(Boolean)
    .join(" ");

  const refs: Awaited<ReturnType<typeof toFile>>[] = [];
  if (uploadPath) {
    const uploadBuf = fs.readFileSync(uploadPath);
    refs.push(await toFile(uploadBuf, "child-photo.png", { type: "image/png" }));
  }
  if (styleCardRefPath) {
    const styleBuf = fs.readFileSync(styleCardRefPath);
    const { mime, ext } = guessImageMime(styleCardRefPath);
    refs.push(await toFile(styleBuf, `style_card_ref${ext}`, { type: mime }));
  }

  if (refs.length > 0) {
    const res = await withOpenAIRetry("anchor_edit", () =>
      client.images.edit({
        model: imageModel,
        image: refs.length === 1 ? refs[0] : (refs as never),
        prompt: anchorPrompt,
        size: "1024x1024",
        quality,
      })
    );
    params.costTracker?.addImageCall("anchor_edit", imageModel, "1024x1024", quality);
    await saveImageResponseToFile(res.data?.[0], anchorPath);
  } else {
    const res = await withOpenAIRetry("anchor_generate", () =>
      client.images.generate({
        model: imageModel,
        prompt: anchorPrompt,
        size: "1024x1024",
        quality,
      })
    );
    params.costTracker?.addImageCall("anchor_generate", imageModel, "1024x1024", quality);
    await saveImageResponseToFile(res.data?.[0], anchorPath);
  }

  return anchorPath;
}

/**
 * Generates a stylized canonical anchor for a family member or pet companion
 * (`companion_anchor.png`) so the raw uploaded photo can be deleted immediately.
 */
export async function generateCompanionAnchor(params: {
  payload: StorybookOrderPayload;
  visualBible: StoryVisualBible;
  cleanDir: string;
  costTracker?: AiCostTracker;
}): Promise<string | null> {
  const isAllowed =
    params.payload.companionType === "family" ||
    params.payload.companionType === "pet";
  const uploadPath = isAllowed
    ? resolveUploadPath(params.payload.companionPhotoUploadId)
    : null;
  if (!uploadPath) return null;

  const compAnchorPath = path.join(params.cleanDir, "companion_anchor.png");
  const [{ imageClient: client, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);

  if (!client) {
    await renderDemoArt(
      compAnchorPath,
      "classic",
      params.payload.companionName || "Companion",
      "Canonical Companion Portrait Anchor",
      1
    );
    return compAnchorPath;
  }

  const imageModel = config.storybookImageModel;
  const quality = config.storybookImageQuality;
  const styleCfg = resolveStorybookStyle(sbConfig, params.payload.artStyle);
  const mediumRule = resolveMediumTranslationRule(styleCfg);
  const negativeRules = resolveNegativeRules(styleCfg);
  const styleCardRefPath =
    config.storybookStyleRefEnabled && isReadableImageFile(styleCfg.previewImagePath)
      ? styleCfg.previewImagePath
      : null;
  const authoritativeFacts = [
    params.payload.companionType === "pet" && params.payload.companionSpecies
      ? `species=${params.payload.companionSpecies}`
      : null,
    params.payload.companionType === "family" && params.payload.companionRelation
      ? `relation=${params.payload.companionRelation}`
      : null,
    params.payload.companionGender ? `gender=${params.payload.companionGender}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const refRoles = [
    "Image 1 (companion-photo.png) is the COMPANION IDENTITY REFERENCE ONLY (keep ONLY recognizable species, hair/fur color, coat markings, ear shape, glasses/beard if any, and warm expression; completely discard photo background and realistic skin/fur photography).",
  ];
  if (styleCardRefPath) {
    refRoles.push(
      `Image 2 (style_card_ref) is an ART STYLE & MEDIUM REFERENCE ONLY (strictly match ${describeStyleRefTraits(styleCfg)} — NEVER copy its characters, species, clothes, season/snow, or background scenery).`
    );
  }

  const prompt = [
    `Create a warm children's storybook canonical companion reference portrait on a clean soft neutral backdrop matching the target medium.`,
    `Style: ${params.visualBible.styleLock}.`,
    `Medium execution (mandatory): ${mediumRule}`,
    `REFERENCE ROLES (strict): ${refRoles.join(" ")}`,
    authoritativeFacts
      ? `Authoritative identity (${authoritativeFacts} — NEVER change species or gender):`
      : "Companion:",
    `${params.visualBible.companionLock || params.payload.companionName || "companion"}.`,
    `${negativeRules} No text, no labels, single portrait only.`,
  ].join(" ");

  const uploadBuf = fs.readFileSync(uploadPath);
  const refs = [await toFile(uploadBuf, "companion-photo.png", { type: "image/png" })];
  if (styleCardRefPath) {
    const styleBuf = fs.readFileSync(styleCardRefPath);
    const { mime, ext } = guessImageMime(styleCardRefPath);
    refs.push(await toFile(styleBuf, `style_card_ref${ext}`, { type: mime }));
  }
  const res = await withOpenAIRetry("companion_anchor", () =>
    client.images.edit({
      model: imageModel,
      image: refs.length === 1 ? refs[0] : (refs as never),
      prompt,
      size: "1024x1024",
      quality,
    })
  );
  params.costTracker?.addImageCall("companion_anchor", imageModel, "1024x1024", quality);
  await saveImageResponseToFile(res.data?.[0], compAnchorPath);
  return compAnchorPath;
}

async function generateSceneWithReferences(params: {
  anchorPath: string;
  companionAnchorPath: string | null;
  styleRefPath?: string | null;
  prompt: string;
  outPath: string;
  size: "1024x1024" | "1536x1024" | "1024x1536";
  costTracker?: AiCostTracker;
  costStep?: string;
  isQaRetry?: boolean;
}): Promise<void> {
  const { imageClient: client, config } = await getCmsOpenAIRuntime();
  if (!client) {
    throw new Error("OpenAI client unavailable");
  }

  const imageModel = config.storybookImageModel;
  const quality = config.storybookImageQuality;
  const anchorBuf = fs.readFileSync(params.anchorPath);
  const refs = [await toFile(anchorBuf, "anchor.png", { type: "image/png" })];

  if (isReadableImageFile(params.companionAnchorPath)) {
    const compBuf = fs.readFileSync(params.companionAnchorPath);
    refs.push(await toFile(compBuf, "companion_anchor.png", { type: "image/png" }));
  }

  if (
    config.storybookStyleRefEnabled &&
    isReadableImageFile(params.styleRefPath)
  ) {
    const styleBuf = fs.readFileSync(params.styleRefPath);
    const { mime, ext } = guessImageMime(params.styleRefPath);
    refs.push(await toFile(styleBuf, `style_ref${ext}`, { type: mime }));
  }

  const res = await withOpenAIRetry(`scene_${params.size}`, () =>
    client.images.edit({
      model: imageModel,
      image: refs.length === 1 ? refs[0] : (refs as never),
      prompt: params.prompt,
      size: params.size,
      quality,
    })
  );
  params.costTracker?.addImageCall(
    params.costStep || `scene_${params.size}`,
    imageModel,
    params.size,
    quality,
    Boolean(params.isQaRetry)
  );

  await saveImageResponseToFile(res.data?.[0], params.outPath);
}

/**
 * Pairwise A vs B Vision judge (BookAgent Best-of-N safeguard): ensures a QA/TCC
 * regeneration never blindly overwrites a better original illustration.
 */
async function selectBetterCandidateImage(params: {
  anchorPath: string;
  companionAnchorPath: string | null;
  contextRefPath?: string | null;
  originalPath: string;
  candidatePath: string;
  expectedSummary: string;
  requestedFix: string;
  fallbackWinner?: "A" | "B";
  costTracker?: AiCostTracker;
  costStep?: string;
}): Promise<"A" | "B"> {
  const fallback = params.fallbackWinner ?? "A";
  const { directorClient: client, config } = await getCmsOpenAIRuntime();
  if (!client) return fallback;

  try {
    const [anchorUrl, compUrl, ctxUrl, imgA, imgB] = await Promise.all([
      toVisionThumbnailDataUrl(params.anchorPath, 384, 78),
      params.companionAnchorPath
        ? toVisionThumbnailDataUrl(params.companionAnchorPath, 384, 78)
        : Promise.resolve(null),
      params.contextRefPath
        ? toVisionThumbnailDataUrl(params.contextRefPath, 384, 78)
        : Promise.resolve(null),
      toVisionThumbnailDataUrl(params.originalPath, 512, 80),
      toVisionThumbnailDataUrl(params.candidatePath, 512, 80),
    ]);
    if (!imgA || !imgB) return fallback;

    const content: Array<
      { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: `Compare TWO children's book illustration candidates (Image A = original attempt, Image B = repaired attempt) for this scene:
Expected scene: ${params.expectedSummary}
Defect that Image B tried to fix: ${params.requestedFix}

Pick the OVERALL BETTER illustration considering (in strict priority order):
1) CHILD-SAFETY VETO: if one image has anything frightening, violent, or unsafe for young children and the other is safe, ALWAYS choose the safe image.
2) Identity & series consistency with the attached canonical character reference(s) and book cover style context (if attached).
3) Whether the requested defect is genuinely fixed without introducing new anatomy, occlusion, motif-bleed, or text defects.
4) Artistic quality and fidelity to the scene text.

Return strict JSON ONLY: { "winner": "A" | "B", "reason": "brief 1-sentence reason" }`,
      },
    ];
    if (anchorUrl) {
      content.push({ type: "text", text: "[CHILD CANONICAL REFERENCE]" });
      content.push({ type: "image_url", image_url: { url: anchorUrl } });
    }
    if (compUrl) {
      content.push({ type: "text", text: "[COMPANION CANONICAL REFERENCE]" });
      content.push({ type: "image_url", image_url: { url: compUrl } });
    }
    if (ctxUrl) {
      content.push({ type: "text", text: "[BOOK COVER / SERIES STYLE CONTEXT]" });
      content.push({ type: "image_url", image_url: { url: ctxUrl } });
    }
    content.push({ type: "text", text: "[IMAGE A — ORIGINAL ATTEMPT]" });
    content.push({ type: "image_url", image_url: { url: imgA } });
    content.push({ type: "text", text: "[IMAGE B — REPAIRED ATTEMPT]" });
    content.push({ type: "image_url", image_url: { url: imgB } });

    const res = await withOpenAIRetry("vision_qa_compare", () =>
      client.chat.completions.create({
        ...buildChatModelParams(
          0.1,
          250,
          config.storybookDirectorModel,
          config.storybookDirectorReasoningEffort
        ),
        messages: [
          {
            role: "system",
            content:
              "You are a strict children's book art director choosing the better of two illustration candidates. Return strict JSON only.",
          },
          { role: "user", content },
        ],
      })
    );
    params.costTracker?.addChatUsage(
      params.costStep || "vision_qa_compare",
      config.storybookDirectorModel,
      res.usage,
      true
    );

    const parsed = parseJsonLoose<{ winner?: string; reason?: string }>(
      res.choices[0]?.message?.content || ""
    );
    const verdict = parsed?.winner?.trim().toUpperCase();
    if (verdict === "A") {
      console.info(
        `[vision-qa] kept original attempt A for ${path.basename(params.originalPath)}: ${parsed?.reason || "original scored higher"}`
      );
      return "A";
    }
    if (verdict === "B") {
      return "B";
    }
    return fallback;
  } catch (err) {
    console.warn(`[vision-qa] pairwise comparison failed, falling back to ${fallback}:`, err);
    return fallback;
  }
}

/**
 * Identity-aware Vision QA gate (gpt-6.2-sol): inspects generated artwork TOGETHER with
 * the canonical character reference portrait(s) for identity drift, motif bleed,
 * depth/occlusion errors, prop geometry, hand/limb glitches, and format/safety issues,
 * then performs at most 1 targeted regeneration with Best-of-2 selection.
 */
async function verifyAndRepairSceneImage(params: {
  anchorPath: string;
  companionAnchorPath: string | null;
  /** Companion reference passed to Vision QA even when companion is distant (not attached to images.edit). */
  qaCompanionAnchorPath?: string | null;
  styleRefPath?: string | null;
  visualBible?: StoryVisualBible;
  prompt: string;
  outPath: string;
  size: "1024x1024" | "1536x1024" | "1024x1536";
  expectedSummary: string;
  costTracker?: AiCostTracker;
  costStep?: string;
}): Promise<void> {
  await generateSceneWithReferences({
    anchorPath: params.anchorPath,
    companionAnchorPath: params.companionAnchorPath,
    styleRefPath: params.styleRefPath,
    prompt: params.prompt,
    outPath: params.outPath,
    size: params.size,
    costTracker: params.costTracker,
    costStep: params.costStep,
  });

  const { directorClient: client, config } = await getCmsOpenAIRuntime();
  if (!config.storybookVisionQaEnabled) {
    return;
  }

  if (!client || !isReadableImageFile(params.outPath)) {
    return;
  }

  try {
    const qaCompanionRef = params.qaCompanionAnchorPath ?? params.companionAnchorPath;
    const [pageDataUrl, anchorDataUrl, companionDataUrl] = await Promise.all([
      toVisionThumbnailDataUrl(params.outPath, 768, 84),
      toVisionThumbnailDataUrl(params.anchorPath, 448, 78),
      qaCompanionRef
        ? toVisionThumbnailDataUrl(qaCompanionRef, 448, 78)
        : Promise.resolve(null),
    ]);
    if (!pageDataUrl) return;

    const directorModel = config.storybookDirectorModel;
    const directorEffort = config.storybookDirectorReasoningEffort;
    const sbConfig = await getStorybookRuntimeConfig();
    const qaPromptCustom =
      sbConfig.prompts.visionQa?.trim() || config.prompts["storybook-vision-qa"]?.trim();
    const qaBase = qaPromptCustom || DEFAULT_STORYBOOK_PROMPTS.visionQa;
    const qaIdentityAddon =
      /Identity Fidelity|Motif Bleed/i.test(qaBase)
        ? ""
        : `\n5) Identity Fidelity vs attached reference portrait(s): verify child hair/eyes/glasses/outfit colors and companion species/coat match the reference(s).\n6) Motif Bleed & Prop Geometry: reject clothing patterns leaking onto unrelated props (sails, mugs, watering cans, robots) or mutated prop handles/spouts.`;

    const visualContextLines = [
      `Expected scene summary: ${params.expectedSummary}`,
      params.visualBible?.clothingLock
        ? `Locked outfit: ${params.visualBible.clothingLock}`
        : null,
      params.visualBible?.motifOwnershipLock
        ? `Motif ownership lock: ${params.visualBible.motifOwnershipLock}`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    const userContent: Array<
      { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: `${visualContextLines}
${qaBase}${qaIdentityAddon}

Scoring: "score" is 0.0 to 1.0 (score >= 0.75 => passed=true; score < 0.75 => passed=false).
Return ONLY valid JSON:
{ "passed": true/false, "score": 0.9, "defectFix": "concise 1-sentence English visual fix instruction if passed=false, else empty string" }`,
      },
    ];
    if (anchorDataUrl) {
      userContent.push({ type: "text", text: "[CHILD CANONICAL REFERENCE]" });
      userContent.push({ type: "image_url", image_url: { url: anchorDataUrl } });
    }
    if (companionDataUrl) {
      userContent.push({ type: "text", text: "[COMPANION CANONICAL REFERENCE]" });
      userContent.push({ type: "image_url", image_url: { url: companionDataUrl } });
    }
    userContent.push({ type: "text", text: "[GENERATED ILLUSTRATION TO INSPECT]" });
    userContent.push({ type: "image_url", image_url: { url: pageDataUrl } });

    const qaRes = await withOpenAIRetry("vision_qa", () =>
      client.chat.completions.create({
        ...buildChatModelParams(0.1, 450, directorModel, directorEffort),
        messages: [
          {
            role: "system",
            content:
              "You are a strict children's book art QA and identity director. Inspect the generated illustration against the canonical reference portrait(s) for major objective defects only. NEVER fail an image over tiny handedness or micro-trim nitpicks (such as left-vs-right cuff embroidery placement or minor pose/shade variations) — reject ONLY clear defects (wrong face/hair/glasses/species, motif bleeding onto unrelated props, broken prop geometry, anatomy/occlusion errors, duplicate clones, split panels, visible text, or unsafe content). Return strict JSON only.",
          },
          {
            role: "user",
            content: userContent,
          },
        ],
      })
    );
    params.costTracker?.addChatUsage("vision_qa", directorModel, qaRes.usage, true);

    const qa = parseJsonLoose<{
      passed?: boolean;
      score?: number;
      defectFix?: string;
    }>(qaRes.choices[0]?.message?.content || "");
    if (!qa) return;

    const failedByScore = typeof qa.score === "number" && Number.isFinite(qa.score) && qa.score < 0.75;
    if (qa.passed === false || failedByScore) {
      const fixText =
        qa.defectFix?.trim() ||
        "Preserve exact child and companion identity from canonical references, keep all props plain and anatomically accurate, avoid motif bleed or text, and keep the artwork 100% child-safe.";
      console.warn(
        `[vision-qa] regenerating ${path.basename(params.outPath)} (score=${qa.score ?? "n/a"}): ${fixText}`
      );
      const candidatePath = `${params.outPath}.qa_candidate.png`;
      try {
        await generateSceneWithReferences({
          anchorPath: params.anchorPath,
          companionAnchorPath: params.companionAnchorPath,
          styleRefPath: params.styleRefPath,
          prompt: `${params.prompt} CRITICAL VISUAL FIX: ${fixText}`,
          outPath: candidatePath,
          size: params.size,
          costTracker: params.costTracker,
          costStep: `${params.costStep || "scene"}_qa_repair`,
          isQaRetry: true,
        });

        const winner = await selectBetterCandidateImage({
          anchorPath: params.anchorPath,
          companionAnchorPath: qaCompanionRef,
          contextRefPath: params.styleRefPath,
          originalPath: params.outPath,
          candidatePath,
          expectedSummary: params.expectedSummary,
          requestedFix: fixText,
          fallbackWinner: "B",
          costTracker: params.costTracker,
          costStep: `${params.costStep || "scene"}_qa_compare`,
        });

        if (winner === "B" && isReadableImageFile(candidatePath)) {
          fs.renameSync(candidatePath, params.outPath);
        }
      } finally {
        if (fs.existsSync(candidatePath)) {
          fs.unlinkSync(candidatePath);
        }
      }
    }
  } catch (qaErr) {
    console.warn("[vision-qa] skipped due to transient error:", qaErr);
  }
}

export const PREVIEW_ILLUSTRATED_PAGES = 2;

async function renderSingleBookPage(params: {
  page: StoryPageItem;
  payload: StorybookOrderPayload;
  visualBible: StoryVisualBible;
  styleConfig: StorybookStyleConfig;
  anchorPath: string;
  companionAnchorPath: string | null;
  styleRefPath: string | null;
  styleRefEnabled: boolean;
  cleanDir: string;
  previewDir: string;
  client: OpenAI | null;
  costTracker?: AiCostTracker;
}): Promise<StoryPageItem> {
  const {
    page,
    payload,
    visualBible,
    styleConfig,
    anchorPath,
    companionAnchorPath,
    styleRefPath,
    styleRefEnabled,
    cleanDir,
    previewDir,
    client,
  } = params;
  const size: "1024x1024" | "1536x1024" =
    payload.layoutMode === "panorama" ? "1536x1024" : "1024x1024";
  const cleanFile = `page_${page.pageNumber}.png`;
  const previewFile = `page_${page.pageNumber}_preview.jpg`;
  const cleanPath = path.join(cleanDir, cleanFile);
  const previewPath = path.join(previewDir, previewFile);

  if (!client) {
    await renderDemoArt(
      cleanPath,
      payload.layoutMode,
      `${page.pageNumber}. ${page.heading}`,
      page.imagePrompt,
      page.pageNumber
    );
  } else {
    const hasCompanionFile = isReadableImageFile(companionAnchorPath);
    const useCompanionRef =
      page.companionPresent !== false &&
      page.companionInForeground !== false &&
      hasCompanionFile;
    const qaCompanionRef =
      page.companionPresent !== false && hasCompanionFile
        ? companionAnchorPath
        : null;
    const effectiveStyleRef =
      styleRefEnabled && isReadableImageFile(styleRefPath)
        ? styleRefPath
        : null;
    const prompt = buildIllustrationPrompt({
      scenePrompt: page.imagePrompt,
      visualBible,
      styleConfig,
      layoutMode: payload.layoutMode,
      textZone: page.textZone,
      shotType: page.shotType,
      cameraAngle: page.cameraAngle,
      subjectPoseAndGaze: page.subjectPoseAndGaze,
      activeEntities: page.activeEntities,
      continuityState: page.continuityState,
      layoutTopology: page.layoutTopology,
      affectiveCue: page.affectiveCue,
      companionPresent: page.companionPresent,
      companionInForeground: page.companionInForeground,
      hasCompanionRef: useCompanionRef,
      hasStyleRef: Boolean(effectiveStyleRef),
    });
    await verifyAndRepairSceneImage({
      anchorPath,
      companionAnchorPath: useCompanionRef ? companionAnchorPath : null,
      qaCompanionAnchorPath: qaCompanionRef,
      styleRefPath: effectiveStyleRef,
      visualBible,
      prompt,
      outPath: cleanPath,
      size,
      expectedSummary: `${page.heading}: ${page.text}`,
      costTracker: params.costTracker,
      costStep: `page_${page.pageNumber}`,
    });
  }

  await createWatermarkedPreviewImage(cleanPath, previewPath, payload.lang);
  return {
    ...page,
    cleanImageFile: cleanFile,
    previewImageFile: previewFile,
    imageRevision: page.imageRevision || 1,
  };
}

/**
 * Stage 1 (pre-payment preview): generates Cover + first `previewPageLimit` pages
 * (default 2) and leaves remaining pages as text-only until payment hold/capture.
 */
export async function generatePreviewBookIllustrations(params: {
  payload: StorybookOrderPayload;
  visualBible: StoryVisualBible;
  coverPrompt: string;
  pages: StoryPageItem[];
  anchorPath: string;
  companionAnchorPath: string | null;
  cleanDir: string;
  previewDir: string;
  previewPageLimit?: number;
  onProgress?: (completed: number, total: number) => void;
  costTracker?: AiCostTracker;
}): Promise<{
  coverCleanFile: string;
  coverPreviewFile: string;
  pages: StoryPageItem[];
}> {
  const [{ imageClient: client, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);
  const styleConfig = resolveStorybookStyle(sbConfig, params.payload.artStyle);
  const limit = Math.max(
    1,
    params.previewPageLimit ?? sbConfig.previewPagesCount ?? PREVIEW_ILLUSTRATED_PAGES
  );
  const previewIndices = params.pages
    .map((p, idx) => ({ p, idx }))
    .filter(({ p }) => p.pageNumber <= limit)
    .map(({ idx }) => idx);

  const totalTasks = 1 + previewIndices.length;
  let completed = 0;

  const coverCleanFile = "cover.png";
  const coverPreviewFile = "cover_preview.jpg";
  const coverCleanPath = path.join(params.cleanDir, coverCleanFile);
  const coverPreviewPath = path.join(params.previewDir, coverPreviewFile);

  const hasCoverCompanionRef = Boolean(
    params.companionAnchorPath && fs.existsSync(params.companionAnchorPath)
  );
  const coverStyleCardRef =
    config.storybookStyleRefEnabled && isReadableImageFile(styleConfig.previewImagePath)
      ? styleConfig.previewImagePath
      : null;
  const coverFullPrompt = buildIllustrationPrompt({
    scenePrompt: params.coverPrompt,
    visualBible: params.visualBible,
    styleConfig,
    layoutMode: "classic",
    isCover: true,
    hasCompanionRef: hasCoverCompanionRef,
    hasStyleRef: Boolean(coverStyleCardRef),
    styleRefKind: "style_card",
  });

  if (!client) {
    await renderDemoArt(
      coverCleanPath,
      "cover_portrait",
      params.payload.childName,
      "Demo Cover Illustration",
      0
    );
  } else {
    await verifyAndRepairSceneImage({
      anchorPath: params.anchorPath,
      companionAnchorPath: params.companionAnchorPath,
      styleRefPath: coverStyleCardRef,
      visualBible: params.visualBible,
      prompt: coverFullPrompt,
      outPath: coverCleanPath,
      size: "1024x1536",
      expectedSummary: `Book cover for ${params.payload.childName}: ${params.coverPrompt}`,
      costTracker: params.costTracker,
      costStep: "cover",
    });
  }
  await createWatermarkedPreviewImage(coverCleanPath, coverPreviewPath, params.payload.lang);
  completed += 1;
  params.onProgress?.(completed, totalTasks);

  const updatedPages: StoryPageItem[] = params.pages.map((p) => ({ ...p }));
  const concurrency = 2;
  let cursor = 0;

  async function worker() {
    while (cursor < previewIndices.length) {
      const idx = previewIndices[cursor++];
      updatedPages[idx] = await renderSingleBookPage({
        page: params.pages[idx],
        payload: params.payload,
        visualBible: params.visualBible,
        styleConfig,
        anchorPath: params.anchorPath,
        companionAnchorPath: params.companionAnchorPath,
        styleRefPath: coverCleanPath,
        styleRefEnabled: config.storybookStyleRefEnabled,
        cleanDir: params.cleanDir,
        previewDir: params.previewDir,
        client,
        costTracker: params.costTracker,
      });
      completed += 1;
      params.onProgress?.(completed, totalTasks);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, previewIndices.length)) }, worker));

  return {
    coverCleanFile,
    coverPreviewFile,
    pages: updatedPages,
  };
}

/**
 * Stage 2 (post-payment finalization / resume): renders any page missing its clean/preview artwork
 * using the stored canonical anchor, cover style reference & Visual Bible, invoking `onPageComplete` right after each page.
 */
export async function generateRemainingBookIllustrations(params: {
  payload: StorybookOrderPayload;
  visualBible: StoryVisualBible;
  pages: StoryPageItem[];
  anchorPath: string;
  companionAnchorPath: string | null;
  coverCleanPath?: string | null;
  cleanDir: string;
  previewDir: string;
  onPageComplete?: (
    updatedPages: StoryPageItem[],
    completed: number,
    totalRemaining: number
  ) => void | Promise<void>;
  costTracker?: AiCostTracker;
}): Promise<StoryPageItem[]> {
  const [{ imageClient: client, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);
  const styleConfig = resolveStorybookStyle(sbConfig, params.payload.artStyle);
  const updatedPages: StoryPageItem[] = params.pages.map((p) => ({ ...p }));
  const resolvedStyleRefPath =
    params.coverCleanPath ?? path.join(params.cleanDir, "cover.png");

  const pendingIndices = updatedPages
    .map((p, idx) => {
      const hasClean =
        Boolean(p.cleanImageFile) &&
        fs.existsSync(path.join(params.cleanDir, p.cleanImageFile!));
      const hasPreview =
        Boolean(p.previewImageFile) &&
        fs.existsSync(path.join(params.previewDir, p.previewImageFile!));
      return hasClean && hasPreview ? -1 : idx;
    })
    .filter((idx) => idx >= 0);

  if (pendingIndices.length === 0) {
    return updatedPages;
  }

  const concurrency = 2;
  let cursor = 0;
  let completed = 0;

  async function worker() {
    while (cursor < pendingIndices.length) {
      const idx = pendingIndices[cursor++];
      const rendered = await renderSingleBookPage({
        page: updatedPages[idx],
        payload: params.payload,
        visualBible: params.visualBible,
        styleConfig,
        anchorPath: params.anchorPath,
        companionAnchorPath: params.companionAnchorPath,
        styleRefPath: resolvedStyleRefPath,
        styleRefEnabled: config.storybookStyleRefEnabled,
        cleanDir: params.cleanDir,
        previewDir: params.previewDir,
        client,
        costTracker: params.costTracker,
      });
      updatedPages[idx] = rendered;
      completed += 1;
      await params.onPageComplete?.(
        updatedPages.map((p) => ({ ...p })),
        completed,
        pendingIndices.length
      );
    }
  }

  const done = await Promise.allSettled(Array.from({ length: Math.min(concurrency, pendingIndices.length) }, worker));
  for (const result of done) if (result.status === "rejected") throw result.reason;
  return updatedPages;
}

/**
 * Whole-book Sequence Director (BookAgent TCC paradigm): inspects thumbnail views of
 * the canonical anchor, cover, and ALL illustrated pages in ONE multimodal Vision pass
 * to detect cross-page identity/prop/style drift, then repairs at most 1 outlier page
 * with pairwise A vs B verification so the book can only improve.
 */
export async function runSequenceConsistencyCheckAndRepair(params: {
  payload: StorybookOrderPayload;
  visualBible: StoryVisualBible;
  pages: StoryPageItem[];
  anchorPath: string;
  companionAnchorPath: string | null;
  coverCleanPath?: string | null;
  cleanDir: string;
  previewDir: string;
  costTracker?: AiCostTracker;
}): Promise<{
  pages: StoryPageItem[];
  sequenceScore?: number;
  sequenceIssues?: string[];
  repairedPageNumber?: number;
}> {
  const [{ directorClient, imageClient, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);
  const updatedPages: StoryPageItem[] = params.pages.map((p) => ({ ...p }));

  if (
    !config.storybookSequenceQaEnabled ||
    !directorClient ||
    !imageClient ||
    updatedPages.length < 2
  ) {
    return { pages: updatedPages };
  }

  try {
    const resolvedCoverPath =
      params.coverCleanPath ?? path.join(params.cleanDir, "cover.png");
    const [anchorThumb, compThumb, coverThumb] = await Promise.all([
      toVisionThumbnailDataUrl(params.anchorPath, 384, 78),
      params.companionAnchorPath
        ? toVisionThumbnailDataUrl(params.companionAnchorPath, 384, 78)
        : Promise.resolve(null),
      toVisionThumbnailDataUrl(resolvedCoverPath, 384, 78),
    ]);

    const pageThumbs = await Promise.all(
      updatedPages.map(async (p) => {
        if (!p.cleanImageFile) return null;
        const full = path.join(params.cleanDir, p.cleanImageFile);
        const url = await toVisionThumbnailDataUrl(full, 448, 78);
        return url ? { page: p, url } : null;
      })
    );
    const validPages = pageThumbs.filter(
      (x): x is { page: StoryPageItem; url: string } => Boolean(x)
    );
    if (validPages.length < 2) {
      return { pages: updatedPages };
    }

    const content: Array<
      { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: `You are the SEQUENCE DIRECTOR for a children's picture book. Inspect the ENTIRE sequence of illustrations together against the canonical reference(s) and VisualBible:
- Main character: ${params.visualBible.characterLock}
- Locked outfit: ${params.visualBible.clothingLock}
${params.visualBible.companionLock ? `- Companion: ${params.visualBible.companionLock}` : ""}
${params.visualBible.keyObjectsLock ? `- Recurring story object(s): ${params.visualBible.keyObjectsLock}` : ""}
${params.visualBible.motifOwnershipLock ? `- Motif ownership lock: ${params.visualBible.motifOwnershipLock}` : ""}
- Style & palette: ${params.visualBible.styleLock} | ${params.visualBible.paletteLock}

Evaluate WHOLE-BOOK consistency across all pages:
1) Character continuity: does the child keep the same hair, glasses, face, age, and outfit colors across all pages?
2) Companion & recurring object continuity: do companion species/markings and recurring vehicles/toys stay consistent?
3) Art style & palette cohesion: does any single page jarringly clash in medium/brush/color temperature or suffer from motif bleed?
4) Narrative progression: does each illustration match its page text without cloning/missing main subjects?

Scoring:
- "score" is 0.0 to 1.0 overall sequence quality.
- score >= 0.78 => "isConsistent": true, "repairs": [].
- score < 0.78 => "isConsistent": false, list at most 2 worst pages in "repairs" ordered worst-first, each with a concise, actionable English visual fix instruction.

Return strict JSON ONLY:
{ "isConsistent": true/false, "score": 0.9, "issues": ["..."], "repairs": [{ "pageNumber": 4, "fix": "..." }] }`,
      },
    ];

    if (anchorThumb) {
      content.push({ type: "text", text: "[CHILD CANONICAL REFERENCE]" });
      content.push({ type: "image_url", image_url: { url: anchorThumb } });
    }
    if (compThumb) {
      content.push({ type: "text", text: "[COMPANION CANONICAL REFERENCE]" });
      content.push({ type: "image_url", image_url: { url: compThumb } });
    }
    if (coverThumb) {
      content.push({ type: "text", text: "[BOOK COVER]" });
      content.push({ type: "image_url", image_url: { url: coverThumb } });
    }
    for (const item of validPages) {
      content.push({
        type: "text",
        text: `[PAGE ${item.page.pageNumber}: ${item.page.heading}] Text: "${item.page.text.slice(0, 800)}"`,
      });
      content.push({ type: "image_url", image_url: { url: item.url } });
    }

    const seqRes = await withOpenAIRetry("sequence_qa", () =>
      directorClient.chat.completions.create({
        ...buildChatModelParams(
          0.1,
          700,
          config.storybookDirectorModel,
          config.storybookDirectorReasoningEffort
        ),
        messages: [
          {
            role: "system",
            content:
              "You are a strict children's picture-book sequence continuity director. Flag only clear cross-page continuity breaks (do not nitpick minor pose or background variations). Return strict JSON only.",
          },
          { role: "user", content },
        ],
      })
    );
    params.costTracker?.addChatUsage(
      "sequence_qa",
      config.storybookDirectorModel,
      seqRes.usage,
      true
    );

    const parsed = parseJsonLoose<{
      isConsistent?: boolean;
      score?: number;
      issues?: string[];
      repairs?: Array<{ pageNumber?: number; fix?: string }>;
    }>(seqRes.choices[0]?.message?.content || "");

    if (!parsed) {
      return { pages: updatedPages };
    }

    const score =
      typeof parsed.score === "number" && Number.isFinite(parsed.score)
        ? parsed.score
        : 1;
    const issues = Array.isArray(parsed.issues)
      ? parsed.issues.map((s) => String(s)).filter(Boolean)
      : [];
    const repairs = Array.isArray(parsed.repairs)
      ? parsed.repairs
          .map((r) => ({
            pageNumber: Number(r?.pageNumber),
            fix: String(r?.fix || "").trim(),
          }))
          .filter((r) => Number.isFinite(r.pageNumber) && r.fix.length > 0)
      : [];

    if ((parsed.isConsistent !== false && score >= 0.78) || repairs.length === 0) {
      return {
        pages: updatedPages,
        sequenceScore: score,
        sequenceIssues: issues,
      };
    }

    // Repair at most 1 worst outlier page to protect budget & latency
    const targetRepair = repairs[0];
    const targetIdx = updatedPages.findIndex(
      (p) => p.pageNumber === targetRepair.pageNumber
    );
    if (targetIdx === -1 || !updatedPages[targetIdx].cleanImageFile) {
      return {
        pages: updatedPages,
        sequenceScore: score,
        sequenceIssues: issues,
      };
    }

    const targetPage = updatedPages[targetIdx];
    const origPath = path.join(params.cleanDir, targetPage.cleanImageFile!);
    if (!fs.existsSync(origPath)) {
      return {
        pages: updatedPages,
        sequenceScore: score,
        sequenceIssues: issues,
      };
    }

    console.warn(
      `[sequence-qa] score=${score.toFixed(2)}, repairing page ${targetPage.pageNumber}: ${targetRepair.fix}`
    );

    const styleConfig = resolveStorybookStyle(sbConfig, params.payload.artStyle);
    const size: "1024x1024" | "1536x1024" =
      params.payload.layoutMode === "panorama" ? "1536x1024" : "1024x1024";
    const hasCompanionFile = isReadableImageFile(params.companionAnchorPath);
    const useCompanionRef =
      targetPage.companionPresent !== false &&
      targetPage.companionInForeground !== false &&
      hasCompanionFile;
    const qaCompanionRef =
      targetPage.companionPresent !== false && hasCompanionFile
        ? params.companionAnchorPath
        : null;
    const effectiveStyleRef =
      config.storybookStyleRefEnabled && isReadableImageFile(resolvedCoverPath)
        ? resolvedCoverPath
        : null;

    const repairPrompt = `${buildIllustrationPrompt({
      scenePrompt: targetPage.imagePrompt,
      visualBible: params.visualBible,
      styleConfig,
      layoutMode: params.payload.layoutMode,
      textZone: targetPage.textZone,
      shotType: targetPage.shotType,
      cameraAngle: targetPage.cameraAngle,
      subjectPoseAndGaze: targetPage.subjectPoseAndGaze,
      activeEntities: targetPage.activeEntities,
      continuityState: targetPage.continuityState,
      layoutTopology: targetPage.layoutTopology,
      affectiveCue: targetPage.affectiveCue,
      companionPresent: targetPage.companionPresent,
      companionInForeground: targetPage.companionInForeground,
      hasCompanionRef: useCompanionRef,
      hasStyleRef: Boolean(effectiveStyleRef),
    })} SEQUENCE CONTINUITY FIX: ${targetRepair.fix}`;

    const candidatePath = `${origPath}.seq_candidate.png`;
    let repairedPageNumber: number | undefined;
    try {
      await generateSceneWithReferences({
        anchorPath: params.anchorPath,
        companionAnchorPath: useCompanionRef ? params.companionAnchorPath : null,
        styleRefPath: effectiveStyleRef,
        prompt: repairPrompt,
        outPath: candidatePath,
        size,
        costTracker: params.costTracker,
        costStep: `page_${targetPage.pageNumber}_seq_repair`,
        isQaRetry: true,
      });

      const winner = await selectBetterCandidateImage({
        anchorPath: params.anchorPath,
        companionAnchorPath: qaCompanionRef,
        contextRefPath: isReadableImageFile(resolvedCoverPath)
          ? resolvedCoverPath
          : null,
        originalPath: origPath,
        candidatePath,
        expectedSummary: `${targetPage.heading}: ${targetPage.text}`,
        requestedFix: targetRepair.fix,
        fallbackWinner: "A",
        costTracker: params.costTracker,
        costStep: `page_${targetPage.pageNumber}_seq_compare`,
      });

      if (winner === "B" && isReadableImageFile(candidatePath)) {
        const nextRevision = (targetPage.imageRevision || 1) + 1;
        const nextCleanFile = `page_${targetPage.pageNumber}_r${nextRevision}.png`;
        const nextPreviewFile = `page_${targetPage.pageNumber}_r${nextRevision}_preview.jpg`;
        const nextCleanPath = path.join(params.cleanDir, nextCleanFile);
        const nextPreviewPath = path.join(params.previewDir, nextPreviewFile);

        fs.renameSync(candidatePath, nextCleanPath);
        await createWatermarkedPreviewImage(
          nextCleanPath,
          nextPreviewPath,
          params.payload.lang
        );

        updatedPages[targetIdx] = {
          ...targetPage,
          cleanImageFile: nextCleanFile,
          previewImageFile: nextPreviewFile,
          imageRevision: nextRevision,
        };
        repairedPageNumber = targetPage.pageNumber;
      }
    } finally {
      if (fs.existsSync(candidatePath)) {
        fs.unlinkSync(candidatePath);
      }
    }

    return {
      pages: updatedPages,
      sequenceScore: score,
      sequenceIssues: issues,
      repairedPageNumber,
    };
  } catch (err) {
    console.warn("[sequence-qa] skipped due to transient error:", err);
    return { pages: updatedPages };
  }
}

/**
 * Regenerates a single page's illustration using the stored canonical anchor + custom prompt tweak.
 */
export async function regenerateSinglePageIllustration(params: {
  payload: StorybookOrderPayload;
  visualBible: StoryVisualBible;
  page: StoryPageItem;
  instruction: string;
  anchorPath: string;
  companionAnchorPath?: string | null;
  coverCleanPath?: string | null;
  cleanDir: string;
  previewDir: string;
  costTracker?: AiCostTracker;
}): Promise<StoryPageItem> {
  const [{ imageClient: client, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);
  const styleConfig = resolveStorybookStyle(sbConfig, params.payload.artStyle);
  const nextRevision = (params.page.imageRevision || 1) + 1;
  const cleanFile = `page_${params.page.pageNumber}_r${nextRevision}.png`;
  const previewFile = `page_${params.page.pageNumber}_r${nextRevision}_preview.jpg`;
  const cleanPath = path.join(params.cleanDir, cleanFile);
  const previewPath = path.join(params.previewDir, previewFile);
  const size: "1024x1024" | "1536x1024" =
    params.payload.layoutMode === "panorama" ? "1536x1024" : "1024x1024";

  const updatedPrompt = `${params.page.imagePrompt}. Requested visual adjustment: ${params.instruction}`;

  if (!client) {
    await renderDemoArt(
      cleanPath,
      params.payload.layoutMode,
      `${params.page.pageNumber}. ${params.page.heading} (v${nextRevision})`,
      updatedPrompt,
      params.page.pageNumber + nextRevision
    );
  } else {
    const hasCompanionFile = isReadableImageFile(params.companionAnchorPath);
    const useCompanionRef =
      params.page.companionPresent !== false &&
      params.page.companionInForeground !== false &&
      hasCompanionFile;
    const qaCompanionRef =
      params.page.companionPresent !== false && hasCompanionFile
        ? params.companionAnchorPath || null
        : null;
    const resolvedCoverPath =
      params.coverCleanPath ?? path.join(params.cleanDir, "cover.png");
    const effectiveStyleRef =
      config.storybookStyleRefEnabled && isReadableImageFile(resolvedCoverPath)
        ? resolvedCoverPath
        : null;

    const fullPrompt = buildIllustrationPrompt({
      scenePrompt: updatedPrompt,
      visualBible: params.visualBible,
      styleConfig,
      layoutMode: params.payload.layoutMode,
      textZone: params.page.textZone,
      shotType: params.page.shotType,
      cameraAngle: params.page.cameraAngle,
      subjectPoseAndGaze: params.page.subjectPoseAndGaze,
      activeEntities: params.page.activeEntities,
      continuityState: params.page.continuityState,
      layoutTopology: params.page.layoutTopology,
      affectiveCue: params.page.affectiveCue,
      companionPresent: params.page.companionPresent,
      companionInForeground: params.page.companionInForeground,
      hasCompanionRef: useCompanionRef,
      hasStyleRef: Boolean(effectiveStyleRef),
    });
    await verifyAndRepairSceneImage({
      anchorPath: params.anchorPath,
      companionAnchorPath: useCompanionRef ? params.companionAnchorPath || null : null,
      qaCompanionAnchorPath: qaCompanionRef,
      styleRefPath: effectiveStyleRef,
      visualBible: params.visualBible,
      prompt: fullPrompt,
      outPath: cleanPath,
      size,
      expectedSummary: `${params.page.heading}: ${params.page.text}. User fix: ${params.instruction}`,
      costTracker: params.costTracker,
      costStep: `edit_page_${params.page.pageNumber}`,
    });
  }

  await createWatermarkedPreviewImage(cleanPath, previewPath, params.payload.lang);

  return {
    ...params.page,
    imagePrompt: updatedPrompt,
    cleanImageFile: cleanFile,
    previewImageFile: previewFile,
    imageRevision: nextRevision,
  };
}
