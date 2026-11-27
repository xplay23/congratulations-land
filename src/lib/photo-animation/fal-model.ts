import { z } from "zod";

export const VEO_LITE = "fal-ai/veo3.1/lite/image-to-video";
export const VEO_FAST = "fal-ai/veo3.1/fast/image-to-video";
export const falEndpoint = z.string().max(180).regex(/^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*){1,8}$/i);

export function normalizeFalEndpoint(value: unknown) {
  if (value === "veo-fast") return VEO_FAST;
  if (value === "veo-lite" || value == null) return VEO_LITE;
  return falEndpoint.parse(value);
}

interface Schema {
  $ref?: string;
  type?: string;
  enum?: unknown[];
  anyOf?: Schema[];
  oneOf?: Schema[];
  minimum?: number;
  maximum?: number;
  default?: unknown;
  properties?: Record<string, Schema>;
  required?: string[];
}

interface OpenApi {
  paths?: Record<string, {post?: {requestBody?: {content?: Record<string, {schema?: Schema}>}}}>;
  components?: {schemas?: Record<string, Schema>};
}

function resolve(schema: Schema | undefined, definitions: Record<string, Schema>) {
  return schema?.$ref ? definitions[schema.$ref.split("/").pop() ?? ""] : schema;
}

function compatibleValue(schema: Schema | undefined, candidates: Array<string | number>, definitions: Record<string, Schema>): string | number | undefined {
  const resolved = resolve(schema, definitions);
  if (!resolved) return undefined;
  if (resolved.anyOf || resolved.oneOf) {
    return (resolved.anyOf ?? resolved.oneOf ?? []).map(item => compatibleValue(item, candidates, definitions)).find(item => item !== undefined);
  }
  return candidates.find(value => {
    if (resolved.enum) return resolved.enum.includes(value);
    if (resolved.type === "string") return typeof value === "string";
    if (resolved.type !== "integer" && resolved.type !== "number") return false;
    return typeof value === "number" && value >= (resolved.minimum ?? -Infinity) && value <= (resolved.maximum ?? Infinity);
  });
}

type Aspect = "16:9" | "9:16";
export type FalPhotoProfile = Record<Aspect, { imageField: string; parameters: Record<string, string | number | boolean> }>;

export async function getFalPhotoProfile(endpoint: string, duration: number, resolution: "720p" | "1080p"): Promise<FalPhotoProfile> {
  if (endpoint === VEO_LITE || endpoint === VEO_FAST) {
    return {
      "16:9": { imageField: "image_url", parameters: { aspect_ratio: "16:9", duration: `${duration}s`, resolution, generate_audio: false, auto_fix: false } },
      "9:16": { imageField: "image_url", parameters: { aspect_ratio: "9:16", duration: `${duration}s`, resolution, generate_audio: false, auto_fix: false } },
    };
  }
  falEndpoint.parse(endpoint);
  const url = new URL("https://fal.ai/api/openapi/queue/openapi.json");
  url.searchParams.set("endpoint_id", endpoint);
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: "error" });
  if (!response.ok) throw new Error("Схема модели fal недоступна.");
  const api = await response.json() as OpenApi;
  const definitions = api.components?.schemas ?? {};
  const request = Object.values(api.paths ?? {}).find(item => item.post?.requestBody)?.post?.requestBody;
  const input = resolve(request?.content?.["application/json"]?.schema, definitions);
  const props = input?.properties ?? {};
  const imageField = ["image_url", "start_image_url", "first_frame_url", "first_image_url"].find(key => compatibleValue(props[key], ["image"], definitions) !== undefined);
  if (!imageField || compatibleValue(props.prompt, ["motion"], definitions) === undefined) {
    throw new Error("Модели нужны другие входные данные. Выберите модель с одним фото и текстом.");
  }
  const durationValue = compatibleValue(props.duration, [duration, String(duration), `${duration}s`], definitions);
  const resolutionValue = compatibleValue(props.resolution, [resolution, resolution.toUpperCase()], definitions);
  if (durationValue === undefined || resolutionValue === undefined) {
    throw new Error("Для модели нельзя задать выбранную длительность или разрешение. Попробуйте изменить параметры или выбрать другую модель.");
  }
  const base: Record<string, string | number | boolean> = { duration: durationValue, resolution: resolutionValue };
  for (const flag of ["generate_audio", "auto_fix"]) {
    if (resolve(props[flag], definitions)?.type === "boolean") base[flag] = false;
  }
  function profile(aspect: Aspect) {
    const parameters = { ...base };
    if (props.aspect_ratio) {
      const value = compatibleValue(props.aspect_ratio, [aspect, "auto"], definitions);
      if (value === undefined) throw new Error("Модель не поддерживает оба формата кадра.");
      parameters.aspect_ratio = value;
    }
    const provided = new Set([imageField, "prompt", ...Object.keys(parameters)]);
    if (input?.required?.some(key => !provided.has(key) && resolve(props[key], definitions)?.default === undefined)) {
      throw new Error("Модели нужны дополнительные обязательные данные.");
    }
    return { imageField: imageField!, parameters };
  }
  return { "16:9": profile("16:9"), "9:16": profile("9:16") };
}
