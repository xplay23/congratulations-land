import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { toFile } from "openai";
import sharp from "sharp";
import { requireAdminApi } from "@/lib/admin-auth";
import { getCmsOpenAIRuntime, withOpenAIRetry } from "@/lib/openai-client";
import {
  getStorybookRuntimeConfig,
  resolveMediumTranslationRule,
  resolveNegativeRules,
  type StorybookMediumPreset,
} from "@/lib/storybook/config";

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

function describeStyleCardTraits(preset: StorybookMediumPreset | undefined): string {
  switch (preset) {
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

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      slug?: string;
      useStyleCardRef?: boolean;
      stylePrompt?: string;
      mediumPreset?: StorybookMediumPreset;
      mediumRuleOverride?: string;
      negativeRulesOverride?: string;
      scenePrompt?: string;
      size?: "1024x1024" | "1536x1024" | "1024x1536";
    };

    const stylePrompt = String(body.stylePrompt || "").trim();
    const scenePrompt = String(body.scenePrompt || "").trim();
    if (!stylePrompt) {
      return NextResponse.json({ error: "stylePrompt is required" }, { status: 400 });
    }
    if (!scenePrompt) {
      return NextResponse.json({ error: "scenePrompt is required" }, { status: 400 });
    }

    const size: "1024x1024" | "1536x1024" | "1024x1536" =
      body.size === "1024x1024" || body.size === "1024x1536" ? body.size : "1536x1024";

    const [{ imageClient: client, config }, sbConfig] = await Promise.all([
      getCmsOpenAIRuntime(),
      getStorybookRuntimeConfig(),
    ]);
    if (!client) {
      return NextResponse.json(
        { error: "Image API key is not configured (check ИИ-сказки settings or .env.local)." },
        { status: 503 }
      );
    }

    const mediumRule = resolveMediumTranslationRule({
      mediumPreset: body.mediumPreset,
      mediumRuleOverride: body.mediumRuleOverride,
    });
    const antiRipple = resolveNegativeRules({
      mediumPreset: body.mediumPreset,
      negativeRulesOverride: body.negativeRulesOverride,
    });

    const matchedStyle = body.slug
      ? sbConfig.styles.find((s) => s.slug === body.slug)
      : undefined;
    const styleCardPath =
      body.useStyleCardRef !== false &&
      config.storybookStyleRefEnabled &&
      matchedStyle?.previewImagePath &&
      fs.existsSync(matchedStyle.previewImagePath)
        ? matchedStyle.previewImagePath
        : null;

    const finalPrompt = [
      `Style: ${stylePrompt}.`,
      `Medium execution (mandatory): ${mediumRule}`,
      styleCardPath
        ? `REFERENCE ROLES (strict): The attached image (style_card_ref) is an ART STYLE & MEDIUM REFERENCE ONLY (strictly match ${describeStyleCardTraits(body.mediumPreset)} — NEVER copy its characters, clothing, animals, season/snow/weather, objects, pose, composition, lighting time-of-day, or background scenery).`
        : null,
      `Prop cleanliness (anti-motif-bleed): keep everyday props and large surfaces (sails, watering cans, mugs, robots, boats, tools) plain, solid, undecorated in the target art medium with clean simple geometry (single handle, single spout) — do not repeat clothing embroidery/motifs onto unrelated props.`,
      `Scene: ${scenePrompt}`,
      `CRITICAL RULES: Single continuous seamless full-bleed children's book illustration only. CHILD-SAFE ONLY. ${antiRipple} NO book fold, NO central crease, NO split screens, NO collage panels, NO borders or frames, NO letters or text inside the image.`,
    ]
      .filter(Boolean)
      .join(" ");

    const started = Date.now();
    const model = config.storybookImageModel;
    const quality = config.storybookImageQuality;

    const res = styleCardPath
      ? await (async () => {
          const buf = fs.readFileSync(styleCardPath);
          const { mime, ext } = guessImageMime(styleCardPath);
          const refFile = await toFile(buf, `style_card_ref${ext}`, { type: mime });
          return withOpenAIRetry("storybook_style_test_edit", () =>
            client.images.edit({
              model,
              image: refFile,
              prompt: finalPrompt,
              size,
              quality,
            })
          );
        })()
      : await withOpenAIRetry("storybook_style_test", () =>
          client.images.generate({
            model,
            prompt: finalPrompt,
            size,
            quality,
          })
        );

    const item = res.data?.[0];
    let rawBuf: Buffer;
    if (item?.b64_json) {
      rawBuf = Buffer.from(item.b64_json, "base64");
    } else if (item?.url) {
      const imgRes = await fetch(item.url);
      if (!imgRes.ok) throw new Error(`Failed downloading test image: ${imgRes.status}`);
      rawBuf = Buffer.from(await imgRes.arrayBuffer());
    } else {
      throw new Error("Image model returned empty response");
    }

    const jpgBuf = await sharp(rawBuf)
      .jpeg({ quality: 90, chromaSubsampling: "4:4:4", mozjpeg: true })
      .toBuffer();

    const imageBase64 = jpgBuf.toString("base64");
    const elapsedSec = (Date.now() - started) / 1000;

    return NextResponse.json({
      imageDataUrl: `data:image/jpeg;base64,${imageBase64}`,
      imageBase64,
      finalPrompt,
      model,
      quality,
      size,
      elapsedSec,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Test image generation failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
