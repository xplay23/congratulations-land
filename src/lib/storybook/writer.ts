import {
  buildChatModelParams,
  getCmsOpenAIRuntime,
  withOpenAIRetry,
} from "@/lib/openai-client";

function renderPromptVars(
  template: string | undefined,
  vars: Record<string, string>
): string | null {
  if (!template || !template.trim()) return null;
  let out = template.trim();
  for (const [key, val] of Object.entries(vars)) {
    out = out.replaceAll(`{{${key}}}`, val);
  }
  return out;
}
import { ART_STYLE_META, TONE_LABELS } from "@/lib/i18n";
import {
  DEFAULT_STORYBOOK_PROMPTS,
  getStorybookRuntimeConfig,
  resolveStorybookStyle,
  type StorybookRuntimeConfig,
} from "./config";
import type { AiCostTracker } from "@/lib/ai-cost";
import type { PhotoVisualPassports } from "./vision";
import type {
  StoryVisualBible,
  StorybookOrderPayload,
  StoryPageItem,
} from "@/lib/types";

export interface WrittenStoryDraft {
  title: string;
  subtitle: string;
  visualBible: StoryVisualBible;
  coverPrompt: string;
  pages: StoryPageItem[];
  modeUsed: "openai" | "demo";
  writerNotes: string[];
}

function getWordRangeByAge(
  ageGroup: StorybookOrderPayload["ageGroup"],
  sbConfig?: StorybookRuntimeConfig
): string {
  const fromCms = sbConfig?.ageGroups.find((a) => a.code === ageGroup)?.wordRange?.trim();
  if (fromCms) return fromCms;
  switch (ageGroup) {
    case "2-3":
      return "25–40";
    case "4-5":
      return "50–70";
    case "6-8":
    default:
      return "75–105";
  }
}

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model did not return valid JSON");
  }
  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}

function buildAppearanceSummary(
  payload: StorybookOrderPayload,
  childVisualPassport?: string
): string {
  const genderWord =
    payload.lang === "uk"
      ? payload.gender === "girl"
        ? "дівчинка"
        : "хлопчик"
      : payload.gender === "girl"
      ? "девочка"
      : "мальчик";

  const parts = [`${genderWord} (${payload.gender}), ageGroup=${payload.ageGroup}`];
  if (payload.hairColor) parts.push(`hair: ${payload.hairColor}`);
  if (payload.eyeColor) parts.push(`eyes: ${payload.eyeColor}`);
  if (payload.hasGlasses) parts.push("wearing round glasses");
  if (childVisualPassport) {
    parts.push(`Vision traits from uploaded photo: ${childVisualPassport}`);
  } else if (payload.photoUploadId) {
    parts.push("visual likeness grounded in uploaded reference portrait");
  }
  return parts.join("; ");
}

function buildCompanionSummary(
  payload: StorybookOrderPayload,
  companionVisualPassport?: string
): string {
  if (payload.companionType === "none") {
    return "none selected by user (NOT required — keep the story centered on the child; do NOT force a locked companion)";
  }

  const parts: string[] = [`type=${payload.companionType}`];
  if (payload.companionType === "pet" && payload.companionSpecies) {
    parts.push(`AUTHORITATIVE species=${payload.companionSpecies}`);
  }
  if (payload.companionType === "family" && payload.companionRelation) {
    parts.push(`AUTHORITATIVE family relation=${payload.companionRelation}`);
  }
  if (payload.companionGender) {
    const pronoun = payload.companionGender === "male" ? "male (he/him)" : "female (she/her)";
    parts.push(`AUTHORITATIVE gender=${pronoun}`);
  }
  if (payload.companionName?.trim()) {
    parts.push(`name=${payload.companionName.trim()}`);
  }
  if (payload.companionDescription?.trim()) {
    parts.push(`userDescription="${payload.companionDescription.trim()}"`);
  }
  if (companionVisualPassport) {
    parts.push(`Vision appearance from uploaded photo: ${companionVisualPassport}`);
  }
  return parts.join("; ");
}

function buildDemoStory(
  payload: StorybookOrderPayload,
  sbConfig?: StorybookRuntimeConfig
): WrittenStoryDraft {
  const isUk = payload.lang === "uk";
  const name = payload.childName.trim();
  const voc = payload.childNameVocative?.trim() || name;
  const isGirl = payload.gender === "girl";
  const hasCompanion = payload.companionType !== "none";
  const fallbackCompanionLabel =
    payload.companionType === "pet" && payload.companionSpecies
      ? payload.companionSpecies
      : payload.companionType === "family" && payload.companionRelation
      ? payload.companionRelation
      : isUk
      ? "вірний супутник"
      : "верный спутник";
  const companion = hasCompanion
    ? `${payload.companionName?.trim() || fallbackCompanionLabel}${
        payload.companionDescription?.trim() ? ` (${payload.companionDescription.trim()})` : ""
      }`
    : isUk
    ? "лісове світлячко"
    : "лесной огонёк";
  const requestedToy = payload.favoriteToy?.trim() || "";
  const toy = requestedToy || (isUk ? "теплий ліхтарик" : "тёплый фонарик");
  const styleDesc = sbConfig
    ? resolveStorybookStyle(sbConfig, payload.artStyle).stylePrompt
    : ART_STYLE_META[payload.artStyle]?.prompt ||
      ART_STYLE_META.watercolor.prompt;

  const visualBible: StoryVisualBible = {
    characterLock: `Consistent young child ${name} (${buildAppearanceSummary(payload)})`,
    clothingLock: "Warm teal wool coat with wooden buttons, knitted raspberry scarf, dark boots",
    companionLock: hasCompanion ? companion : undefined,
    recurringToyLock: requestedToy || undefined,
    styleLock: styleDesc,
    paletteLock: "Deep twilight indigo, warm amber lantern gold, soft cream snow, teal & raspberry accents",
  };

  const title = isUk
    ? `${name} та таємниця Сяючого Маяка`
    : `${name} и тайна Сияющего Маяка`;
  const subtitle = isUk
    ? "Іменна зимова казка для читання вголос"
    : "Именная зимняя сказка для чтения вслух";

  const pagesUk: Omit<StoryPageItem, "cleanImageFile" | "previewImageFile">[] = [
    {
      pageNumber: 1,
      heading: "Знайдений знак",
      text: `Вечірній сніг тихо лягав на підвіконня, коли ${name} помітила на старій полиці те, чого не бачила раніше, — ${toy}. Варто було ${isGirl ? "їй" : "йому"} торкнутися холодного металу, як стрілка м'яко затремтіла і вказала прямо за вікно, туди, де срібляста стежка вела у ${payload.setting.toLowerCase()}.`,
      imagePrompt: `Child ${name} discovering ${toy} on a cozy wooden attic windowsill with snow falling outside at dusk, warm golden lamp light`,
      textZone: "left",
    },
    {
      pageNumber: 2,
      heading: "Зустріч на стежці",
      text: `Біля входу до засніженої галявини на ${name} уже чекав ${companion}. Хрумтів пухкий сніг, а між ялинками виблискували крихітні золоті іскри. «Не бійся, ${voc}, ми впораємося разом!» — наче прошепотів вітер у гілках, і мандрівники рушили вперед.`,
      imagePrompt: `Child ${name} holding ${toy} meeting ${companion} on a snowy pine forest trail bathed in soft blue twilight and golden sparkles`,
      textZone: "right",
    },
    {
      pageNumber: 3,
      heading: "Завмерлий місток",
      text: `Попереду через дзвінкий струмок тягнувся старий дерев'яний місток, вкритий тонким льодом. ${name} не стала поспішати: ${isGirl ? "вона" : "він"} приклала долоню до поруччя, перевірила кожен крок і допомогла перебратися на той бік. Сміливість виявилася не гучною, а дуже уважною.`,
      imagePrompt: `Child ${name} carefully guiding ${companion} across a frosted wooden bridge over a moonlit stream, holding ${toy}`,
      textZone: "left",
    },
    {
      pageNumber: 4,
      heading: "Згаслий ліхтар",
      text: `На високому пагорбі стояв старий маяк. Його кришталеве вікно не світилося, бо всередині застигла зимова тиша. ${name} обережно примостила ${toy} біля центру лінзи, а ${companion} зігрів скло теплим подихом.`,
      imagePrompt: `Inside the glass lantern room of an antique winter lighthouse, child ${name} placing ${toy} near the crystal prism beside ${companion}`,
      textZone: "right",
    },
    {
      pageNumber: 5,
      heading: "Золота іскра",
      text: `Спершу з'явився один тоненький промінь — теплий, немов свічка в долонях. За мить він підхопив срібне сяйво неба, і над верхівками сосен розлилися зелені та золоті стрічки північного дива. Навіть старі сови на гілках затамували подих.`,
      imagePrompt: `Golden and emerald aurora borealis bursting upward from the lighthouse top into the starry night sky while child ${name} and ${companion} watch in wonder`,
      textZone: "left",
    },
    {
      pageNumber: 6,
      heading: "Дорога додому",
      text: `Повертаючись знайомою стежкою, ${name} тримала ${toy} у кишені, але знала напевне: найяскравіший вогник живе не в металі, а в доброму серці. Удома пахло корицею й теплом, а зорі за вікном лагідно підморгували: «Добраніч, ${voc}!»`,
      imagePrompt: `Child ${name} and ${companion} walking back toward a warmly lit cozy cottage in the snow under northern lights`,
      textZone: "right",
    },
  ];

  const pagesRu: Omit<StoryPageItem, "cleanImageFile" | "previewImageFile">[] = [
    {
      pageNumber: 1,
      heading: "Неожиданная находка",
      text: `Вечерний снег тихо ложился на подоконник, когда ${name} ${isGirl ? "заметила" : "заметил"} на старой полке удивительную вещь — ${toy}. Стоило ${isGirl ? "ей" : "ему"} коснуться тёплой поверхности, как в воздухе вспыхнул мягкий золотой отблеск и позвал прямо туда, где начиналась дорога в ${payload.setting.toLowerCase()}.`,
      imagePrompt: `Child ${name} discovering ${toy} on a cozy wooden attic windowsill with snow falling outside at dusk, warm golden lamp light`,
      textZone: "left",
    },
    {
      pageNumber: 2,
      heading: "Спутник на тропе",
      text: `У края заснеженной поляны уже ждал ${companion}. Под ногами похрустывал пушистый снег, а между елями кружились крошечные огоньки. «Вместе мы обязательно справимся!» — улыбнулся ${name}, поправляя тёплый шарф, и они шагнули под высокий звёздный купол.`,
      imagePrompt: `Child ${name} holding ${toy} meeting ${companion} on a snowy pine forest trail bathed in soft blue twilight and golden sparkles`,
      textZone: "right",
    },
    {
      pageNumber: 3,
      heading: "Хрустальный мостик",
      text: `Впереди через звонкий ручей тянулся старый деревянный мостик, покрытый тонким инеем. ${name} не ${isGirl ? "стала" : "стал"} спешить: ${isGirl ? "она" : "он"} осторожно проверил каждую ступеньку и помог своему спутнику перебраться на другой берег. Настоящая смелость всегда оказывается чуткой и бережной.`,
      imagePrompt: `Child ${name} carefully guiding ${companion} across a frosted wooden bridge over a moonlit stream, holding ${toy}`,
      textZone: "left",
    },
    {
      pageNumber: 4,
      heading: "Спящий маяк",
      text: `На вершине холма стоял старинный маяк. Его большое стекло молчало, будто забыло, как дарить свет. ${name} бережно ${isGirl ? "поднесла" : "поднёс"} ${toy} к самому центру хрустальной призмы, а ${companion} прислушался к тихому звону внутри башни.`,
      imagePrompt: `Inside the glass lantern room of an antique winter lighthouse, child ${name} placing ${toy} near the crystal prism beside ${companion}`,
      textZone: "right",
    },
    {
      pageNumber: 5,
      heading: "Пробуждение сияния",
      text: `Сначала вспыхнул один тонкий лучик — тёплый, словно свеча в ладонях. Через секунду он подхватил небесный ветер, и над верхушками сосен затанцевали золотые и изумрудные ленты северного сияния. Весь лес озарился мягким праздничным светом.`,
      imagePrompt: `Golden and emerald aurora borealis bursting upward from the lighthouse top into the starry night sky while child ${name} and ${companion} watch in wonder`,
      textZone: "left",
    },
    {
      pageNumber: 6,
      heading: "Возвращение домой",
      text: `На обратном пути ${name} бережно ${isGirl ? "сжимала" : "сжимал"} ${toy}, но точно ${isGirl ? "знала" : "знал"}: самое главное чудо зажигается от доброты и внимания. Дома уже пахло корицей и уютом, а огни в окнах встречали маленьких героев.`,
      imagePrompt: `Child ${name} and ${companion} walking back toward a warmly lit cozy cottage in the snow under northern lights`,
      textZone: "right",
    },
  ];

  const basePages = (isUk ? pagesUk : pagesRu).slice(0, payload.pageCount);
  if (isUk && !isGirl) {
    // Adjust verb endings for boy in demo template regardless of pageCount
    for (const page of basePages) {
      page.text = page.text
        .replaceAll("помітила", "помітив")
        .replaceAll("не стала", "не став")
        .replaceAll("приклала", "приклав")
        .replaceAll("перевірила", "перевірив")
        .replaceAll("допомогла", "допоміг")
        .replaceAll("примостила", "примостив")
        .replaceAll("тримала", "тримав");
    }
  }

  return {
    title,
    subtitle,
    visualBible,
    coverPrompt: `Enchanting storybook cover featuring child ${name} wearing a teal wool coat and raspberry scarf beside ${companion} holding ${toy} in ${payload.setting}`,
    pages: basePages,
    modeUsed: "demo",
    writerNotes: [
      isUk
        ? "Згенеровано в локальному демо-режимі (додайте OPENAI_API_KEY у .env.local для повної 3-крокової AI-генерації)."
        : "Сгенерировано в локальном демо-режиме (добавьте OPENAI_API_KEY в .env.local для полной 3-шаговой AI-генерации).",
    ],
  };
}

/**
 * 4-Step RU/UA Writer + Visual Director Pipeline:
 * 1) Beat sheet (завязка -> открытие -> препятствие -> кульминация -> развязка)
 * 2) Literary draft + anti-AI cliché editing pass (prose only)
 * 3) Dedicated RU/UA grammar, gender, species & vocative case proofreader
 * 4) Visual Director (gpt-6.2-sol) on the FINAL text: VisualBible + keyObjectsLock + varied camera angles + 1:1 sync + physics sanity
 */
export async function generateThreeStepStory(
  payload: StorybookOrderPayload,
  onProgress?: (step: string, percent: number) => void,
  visionPassports?: PhotoVisualPassports,
  costTracker?: AiCostTracker
): Promise<WrittenStoryDraft> {
  const [{ writerClient, directorClient, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);
  const client = writerClient;
  const dirClient = directorClient ?? writerClient;
  if (!client || !dirClient) {
    onProgress?.("story_beats", 15);
    onProgress?.("story_draft", 24);
    onProgress?.("story_proofread", 32);
    onProgress?.("story_director", 40);
    return buildDemoStory(payload, sbConfig);
  }

  const writerModel = config.storybookWriterModel;
  const writerEffort = config.storybookWriterReasoningEffort;
  const directorModel = config.storybookDirectorModel;
  const directorEffort = config.storybookDirectorReasoningEffort;
  const langName = payload.lang === "uk" ? "Ukrainian (Українська)" : "Russian (Русский)";
  const ageCfg = sbConfig.ageGroups.find((a) => a.code === payload.ageGroup);
  const wordRange = getWordRangeByAge(payload.ageGroup, sbConfig);
  const ageWriterNote = ageCfg?.writerNote?.trim() ? ` (${ageCfg.writerNote.trim()})` : "";
  const toneCfg = sbConfig.tones.find((t) => t.slug === payload.tone);
  const toneBaseLabel =
    toneCfg?.label[payload.lang] ||
    TONE_LABELS[payload.tone]?.[payload.lang] ||
    payload.tone;
  const toneLabel = toneCfg?.promptHint?.trim()
    ? `${toneBaseLabel} (${toneCfg.promptHint.trim()})`
    : toneBaseLabel;
  const resolvedStyle = resolveStorybookStyle(sbConfig, payload.artStyle);
  const styleDesc = resolvedStyle.stylePrompt;
  const hasCompanion = payload.companionType !== "none";
  const appearanceSummary = buildAppearanceSummary(
    payload,
    visionPassports?.childVisualPassport
  );
  const companionSummary = buildCompanionSummary(
    payload,
    visionPassports?.companionVisualPassport
  );
  const requestedToy = payload.favoriteToy?.trim() || "";
  const toySummary = requestedToy
    ? `${requestedToy} (REQUIRED recurring item across the story & VisualBible)`
    : "none selected by user (NOT required — do NOT force a recurring item; leave recurringToyLock empty, though natural everyday props may appear if the scene calls for them)";

  const defaultBeatsSystem = renderPromptVars(DEFAULT_STORYBOOK_PROMPTS.beatsSystem, {
    langName,
  })!;
  const customBeatsSystem = renderPromptVars(
    sbConfig.prompts.beatsSystem || config.prompts["storybook-beats-system"],
    { langName }
  );
  const beatsBase = customBeatsSystem || defaultBeatsSystem;
  const beatsSafetySuffix = /CHILD-SAFETY/i.test(beatsBase)
    ? ""
    : "\nCHILD-SAFETY GUARD: Keep every beat 100% gentle and child-safe (no violence, horror, danger, hate, or adult themes); softly reframe unsafe user inputs into warm fairy-tale metaphors.";
  const beatsSystemPrompt = `${beatsBase}${beatsSafetySuffix}\nReturn strict JSON only.`;

  // Step 1: Story beats (with integrated child-safety check & soft reframing)
  onProgress?.("story_beats", 12);
  const beatsRes = await withOpenAIRetry("story_beats", () =>
    client.chat.completions.create({
      ...buildChatModelParams(0.8, 1500, writerModel, writerEffort),
      messages: [
        {
          role: "system",
          content: beatsSystemPrompt,
        },
        {
          role: "user",
          content: `Create a ${payload.pageCount}-page child-safe story beat outline for:
- Child: ${payload.childName} (vocative if UA: ${payload.childNameVocative || payload.childName}), ${appearanceSummary}${ageWriterNote}
- Tone: ${toneLabel}
- Setting: ${payload.setting}
- Plot idea: ${payload.plotIdea}
- Second character / companion: ${companionSummary}
- Special toy / item: ${toySummary}

Structure the ${payload.pageCount} pages across: inciting wonder -> discovery -> gentle obstacle -> teamwork climax -> cozy resolution.
Keep any recurring vehicle/creature/prop design concrete so it stays visually consistent across pages.
If any input detail was unsafe or scary for young children, gently reframe it to be warm and child-friendly and set "safetyAdjusted": true with a brief "safetyNote".
Return JSON: { "title": "...", "subtitle": "...", "safetyAdjusted": false, "safetyNote": "", "beats": [{ "pageNumber": 1, "beatSummary": "...", "sceneAction": "..." }] }`,
        },
      ],
    })
  );

  costTracker?.addChatUsage("story_beats", writerModel, beatsRes.usage);
  const beatsRaw = beatsRes.choices[0]?.message?.content || "{}";
  const beatsJson = extractJsonObject<{
    title: string;
    subtitle: string;
    safetyAdjusted?: boolean;
    safetyNote?: string;
    beats: Array<{ pageNumber: number; beatSummary: string; sceneAction: string }>;
  }>(beatsRaw);

  const defaultDraftSystem = `You are an acclaimed children's author in ${langName}.
Write warm, rhythmic read-aloud prose (${wordRange} words per page), concrete sensory details matching the chosen setting's season and world (e.g., rustle of leaves, warm bread, creak of wood — never inject snow or winter unless the setting calls for it), zero robotic AI clichés ("вдруг понял, что главное сокровище — дружба"), zero moralizing lectures.
Never put emojis, stars (★), or decorative symbols in titles, headings, or text — use plain Cyrillic prose and standard punctuation only.
Strictly preserve the child's gender and the companion's exact species/relation and gender (e.g. male dog MUST act, sound, and take masculine verbs like a dog — NEVER meow or purr!).
If layoutMode is "panorama", assign alternating "textZone": "left" or "right".`;
  const customDraftSystem = renderPromptVars(
    sbConfig.prompts.draftSystem || config.prompts["storybook-draft-system"],
    { langName, wordRange }
  );
  const draftSystemPrompt = `${customDraftSystem || defaultDraftSystem}\nReturn strict JSON only.`;

  // Step 2: Literary Draft + Anti-AI Liveliness (Prose only, decoupled from visual prompts)
  onProgress?.("story_draft", 22);
  const draftRes = await withOpenAIRetry("story_draft", () =>
    client.chat.completions.create({
      ...buildChatModelParams(0.8, 2600, writerModel, writerEffort),
      messages: [
        {
          role: "system",
          content: draftSystemPrompt,
        },
        {
          role: "user",
          content: `Expand these beats into the complete ${payload.pageCount}-page book text in ${langName}:
Layout mode: ${payload.layoutMode}
Child: ${payload.childName}, ${appearanceSummary}
Companion: ${companionSummary}
Recurring toy: ${toySummary}
Beats JSON: ${JSON.stringify(beatsJson)}

Return JSON:
{
  "title": "...",
  "subtitle": "...",
  "pages": [
    {
      "pageNumber": 1,
      "heading": "Short chapter heading in ${langName}",
      "text": "Vivid read-aloud paragraph (${wordRange} words) in ${langName}",
      "textZone": "left"
    }
  ]
}`,
        },
      ],
    })
  );

  costTracker?.addChatUsage("story_draft", writerModel, draftRes.usage);
  const draftJson = extractJsonObject<{
    title: string;
    subtitle: string;
    pages: Array<{
      pageNumber: number;
      heading: string;
      text: string;
      textZone?: "left" | "right";
    }>;
  }>(draftRes.choices[0]?.message?.content || "{}");

  const defaultProofSystem = `You are a meticulous native ${langName} literary proofreader for children's books.
Check and fix:
1) Case endings and declensions of the child's name "${payload.childName}" (e.g., avoid errors like "вёл Мила" -> "вёл Милу").
2) In Ukrainian: use proper кличний відмінок (${payload.childNameVocative || payload.childName}) in direct speech.
3) Consistent verb/adjective gender for child (${payload.gender === "girl" ? "feminine" : "masculine"}) AND for the companion (${companionSummary}). Fix any species mismatch (e.g. if companion is a dog, remove cat sounds like "муркоче"/"мурлычет").
4) Natural punctuation, em-dashes, and warm read-aloud rhythm without changing the plot or shortening pages below ${wordRange} words. Remove any emojis or decorative symbols like ★/✦.`;
  const customProofSystem = renderPromptVars(
    sbConfig.prompts.proofreadSystem || config.prompts["storybook-proofread-system"],
    {
      langName,
      childName: payload.childName,
      childNameVocative: payload.childNameVocative || payload.childName,
      genderPronoun: payload.gender === "girl" ? "feminine" : "masculine",
      companionSummary,
      wordRange,
    }
  );
  const proofBase = customProofSystem || defaultProofSystem;
  const proofSafetyAddon = /child-safe/i.test(proofBase)
    ? ""
    : "\n5) Child-safety: ensure every line stays warm, gentle, and 100% child-safe (no violence, horror, or adult themes).";
  const proofSystemPrompt = `${proofBase}${proofSafetyAddon}\nReturn strict JSON with the exact structure: { "title": "...", "subtitle": "...", "pages": [{ "pageNumber": 1, "heading": "...", "text": "..." }], "fixesApplied": ["brief note"] }`;

  // Step 3: Dedicated RU/UA Proofreader (before visual directing so visuals sync 1:1 with final text!)
  onProgress?.("story_proofread", 32);
  const proofRes = await withOpenAIRetry("story_proofread", () =>
    client.chat.completions.create({
      ...buildChatModelParams(0.2, 2600, writerModel, writerEffort),
      messages: [
        {
          role: "system",
          content: proofSystemPrompt,
        },
        {
          role: "user",
          content: JSON.stringify({
            title: draftJson.title,
            subtitle: draftJson.subtitle,
            pages: draftJson.pages.map((p) => ({
              pageNumber: p.pageNumber,
              heading: p.heading,
              text: p.text,
            })),
          }),
        },
      ],
    })
  );

  costTracker?.addChatUsage("story_proofread", writerModel, proofRes.usage);
  const proofJson = extractJsonObject<{
    title: string;
    subtitle: string;
    pages: Array<{ pageNumber: number; heading: string; text: string }>;
    fixesApplied?: string[];
  }>(proofRes.choices[0]?.message?.content || "{}");

  const finalTitle = proofJson.title || draftJson.title;
  const finalSubtitle = proofJson.subtitle || draftJson.subtitle;
  const finalTextPages = draftJson.pages.map((p, idx) => {
    const fixed =
      proofJson.pages?.find((fp) => fp.pageNumber === p.pageNumber) ||
      proofJson.pages?.[idx];
    return {
      pageNumber: p.pageNumber || idx + 1,
      heading: fixed?.heading || p.heading,
      text: fixed?.text || p.text,
      textZone: p.textZone || (idx % 2 === 0 ? "left" : "right"),
    };
  });

  const defaultDirectorSystem = renderPromptVars(
    DEFAULT_STORYBOOK_PROMPTS.directorSystem,
    { styleDesc }
  )!;
  const customDirectorSystem = renderPromptVars(
    sbConfig.prompts.directorSystem || config.prompts["storybook-director-system"],
    { styleDesc }
  );
  const directorBase = customDirectorSystem || defaultDirectorSystem;
  const hasFullS2edDirectives =
    /motifOwnershipLock/i.test(directorBase) &&
    /continuityState/i.test(directorBase) &&
    /layoutTopology/i.test(directorBase);
  const directorS2edSupplement = hasFullS2edDirectives
    ? ""
    : `\nADDITIONAL S2ED CONTINUITY & ANTI-MOTIF-BLEED RULES:
- Propagate time-of-day, lighting, location, weather, and held props recurrently from page i-1 to page i in "continuityState" unless page i's text explicitly changes them.
- Populate "activeEntities" with ONLY entities visible on that page, "layoutTopology" with explicit left/right & foreground/midground/background staging, and "affectiveCue" with facial expression/body language.
- Restrict any decorative embroidery/folk motif to ONE single carrier in "motifOwnershipLock" (or "none"); explicitly keep unrelated props (sails, watering cans, mugs, robots, boats, tools) plain, solid, undecorated matte with clean simple geometry.
- Remove non-visual elements (dialogue, thoughts, abstract plot) from "imagePrompt"; focus on 1–2 primary subjects per frame.`;
  const directorSystemPrompt = `${directorBase}${directorS2edSupplement}\nReturn strict JSON only (English prompts, zero text/letters inside images).`;

  // Step 4: Visual Director & Continuity Supervisor (S2ED executable visual state compilation on FINAL text)
  onProgress?.("story_director", 40);
  const directorRes = await withOpenAIRetry("story_director", () =>
    dirClient.chat.completions.create({
      ...buildChatModelParams(0.3, 4200, directorModel, directorEffort),
      messages: [
        {
          role: "system",
          content: directorSystemPrompt,
        },
        {
          role: "user",
          content: JSON.stringify({
            bookTitle: finalTitle,
            layoutMode: payload.layoutMode,
            artStyle: styleDesc,
            child: appearanceSummary,
            companion: companionSummary,
            hasUserCompanion: hasCompanion,
            recurringToy: requestedToy || null,
            finalizedPages: finalTextPages,
            requiredJsonSchema: {
              visualBible: {
                characterLock: "English visual description of main child grounded in child facts/Vision (concise, purely visual)",
                clothingLock: "Consistent world-appropriate outfit across all pages (no temporary props)",
                companionLock: hasCompanion
                  ? "Permanent concise visual description of companion (species, gender, markings — NO one-off props)"
                  : "",
                recurringToyLock: requestedToy
                  ? "Exact English visual description of user's favorite toy"
                  : "",
                keyObjectsLock:
                  "Exact locked design of any recurring plot vehicle/ship/creature/landmark across pages (or empty string if none)",
                motifOwnershipLock:
                  "Single simple symmetric clothing detail that carries any decorative motif/embroidery (e.g. collar trim or both cuffs — avoid asymmetric left-only/right-only trims, or 'none'); all other props/sails/vessels/tools MUST remain plain solid undecorated matte",
                paletteLock: "Consistent cohesive color palette",
              },
              coverPrompt: "Detailed English full-body cover scene prompt (no text)",
              pages: [
                {
                  pageNumber: 1,
                  shotType: "e.g. Wide over-the-shoulder establishing shot",
                  cameraAngle: "e.g. Child-height 3/4 rear angle looking toward pier",
                  subjectPoseAndGaze: "Exact body orientation and gaze inside the scene (never camera stare)",
                  activeEntities: ["child", "companion (ONLY if physically visible on this page)"],
                  continuityState:
                    "Recurrent state carried from previous page + explicit changes on this page (time of day, lighting, weather, location, held items)",
                  layoutTopology:
                    "Explicit spatial map (e.g. foreground left: child facing right; midground center: sailboat angled away; background: sunlit hills)",
                  affectiveCue: "Concrete facial expression and body posture matching this page's emotion",
                  companionPresent: true,
                  companionInForeground: true,
                  imagePrompt:
                    "Complete, vivid, purely visual, physically accurate English scene prompt strictly matching this page's finalized text (zero dialogue/thoughts; unrelated props explicitly plain/undecorated)",
                },
              ],
            },
          }),
        },
      ],
    })
  );

  costTracker?.addChatUsage("story_director", directorModel, directorRes.usage);
  const directorJson = extractJsonObject<{
    visualBible: Omit<StoryVisualBible, "styleLock"> & { styleLock?: string };
    coverPrompt: string;
    pages: Array<{
      pageNumber: number;
      shotType?: string;
      cameraAngle?: string;
      subjectPoseAndGaze?: string;
      activeEntities?: string[];
      continuityState?: string;
      layoutTopology?: string;
      affectiveCue?: string;
      companionPresent?: boolean;
      companionInForeground?: boolean;
      imagePrompt: string;
    }>;
  }>(directorRes.choices[0]?.message?.content || "{}");

  const mergedPages: StoryPageItem[] = finalTextPages.map((p, idx) => {
    const dir =
      directorJson.pages?.find((dp) => dp.pageNumber === p.pageNumber) ||
      directorJson.pages?.[idx];
    const activeEntities = Array.isArray(dir?.activeEntities)
      ? dir!.activeEntities.map((e) => String(e).trim()).filter(Boolean)
      : undefined;
    const inferredCompanionPresent = (() => {
      if (!hasCompanion) return false;
      if (typeof dir?.companionPresent === "boolean") return dir.companionPresent;
      if (activeEntities && activeEntities.length > 0) {
        const compTokens = [
          payload.companionName,
          payload.companionSpecies,
          payload.companionRelation,
          "companion",
          "pet",
          "dog",
          "cat",
          "puppy",
          "kitten",
        ]
          .filter(Boolean)
          .map((t) => String(t).toLowerCase());
        const joined = activeEntities.join(" ").toLowerCase();
        return compTokens.some((tok) => joined.includes(tok));
      }
      return true;
    })();
    const inferredCompanionInForeground = inferredCompanionPresent
      ? typeof dir?.companionInForeground === "boolean"
        ? dir.companionInForeground
        : true
      : false;
    return {
      pageNumber: p.pageNumber,
      heading: p.heading,
      text: p.text,
      imagePrompt:
        dir?.imagePrompt?.trim() ||
        `Scene for page ${p.pageNumber}: ${p.heading}. ${p.text}`,
      shotType: dir?.shotType?.trim() || undefined,
      cameraAngle: dir?.cameraAngle?.trim() || undefined,
      subjectPoseAndGaze: dir?.subjectPoseAndGaze?.trim() || undefined,
      activeEntities,
      continuityState: dir?.continuityState?.trim() || undefined,
      layoutTopology: dir?.layoutTopology?.trim() || undefined,
      affectiveCue: dir?.affectiveCue?.trim() || undefined,
      companionPresent: inferredCompanionPresent,
      companionInForeground: inferredCompanionInForeground,
      textZone: p.textZone,
      imageRevision: 1,
    };
  });

  const visualBible: StoryVisualBible = {
    characterLock: directorJson.visualBible?.characterLock || appearanceSummary,
    clothingLock:
      directorJson.visualBible?.clothingLock ||
      "Cozy storybook outfit matching the story world",
    companionLock: hasCompanion
      ? directorJson.visualBible?.companionLock || companionSummary
      : undefined,
    recurringToyLock: requestedToy
      ? directorJson.visualBible?.recurringToyLock || requestedToy
      : undefined,
    keyObjectsLock: directorJson.visualBible?.keyObjectsLock?.trim() || undefined,
    motifOwnershipLock:
      directorJson.visualBible?.motifOwnershipLock?.trim() || undefined,
    styleLock: styleDesc,
    paletteLock:
      directorJson.visualBible?.paletteLock ||
      "Warm harmonious storybook palette",
  };

  const writerNotes = [...(proofJson.fixesApplied || [])];
  if (beatsJson.safetyAdjusted && beatsJson.safetyNote?.trim()) {
    writerNotes.unshift(`[child-safety] ${beatsJson.safetyNote.trim()}`);
  }

  return {
    title: finalTitle,
    subtitle: finalSubtitle,
    visualBible,
    coverPrompt:
      directorJson.coverPrompt ||
      `Full-body storybook cover featuring ${payload.childName} in ${payload.setting}`,
    pages: mergedPages,
    modeUsed: "openai",
    writerNotes,
  };
}

/**
 * Rewrites a single page text using AI when user clicks Edit with AI quota.
 */
export async function rewriteSinglePageText(params: {
  lang: StorybookOrderPayload["lang"];
  childName: string;
  gender: StorybookOrderPayload["gender"];
  ageGroup: StorybookOrderPayload["ageGroup"];
  bookTitle: string;
  currentHeading: string;
  currentText: string;
  instruction: string;
  costTracker?: AiCostTracker;
}): Promise<{ heading: string; text: string }> {
  const [{ writerClient: client, config }, sbConfig] = await Promise.all([
    getCmsOpenAIRuntime(),
    getStorybookRuntimeConfig(),
  ]);
  if (!client) {
    return {
      heading: params.currentHeading,
      text: `${params.currentText} (${params.instruction})`,
    };
  }

  const writerModel = config.storybookWriterModel;
  const writerEffort = config.storybookWriterReasoningEffort;
  const langName = params.lang === "uk" ? "Ukrainian (Українська)" : "Russian (Русский)";
  const wordRange = getWordRangeByAge(params.ageGroup, sbConfig);

  const res = await withOpenAIRetry("rewrite_page", () =>
    client.chat.completions.create({
      ...buildChatModelParams(0.6, 1000, writerModel, writerEffort),
      messages: [
        {
          role: "system",
          content: `You are a native ${langName} children's book editor. Rewrite only this page cleanly (${wordRange} words), preserving proper ${langName} grammar, declensions for "${params.childName}", gender (${params.gender}), and 100% child-safe gentle content (no violence, horror, or adult themes). Return strict JSON: { "heading": "...", "text": "..." }`,
        },
        {
          role: "user",
          content: `Book: ${params.bookTitle}
Current heading: ${params.currentHeading}
Current text: ${params.currentText}
User edit instruction: ${params.instruction}`,
        },
      ],
    })
  );

  params.costTracker?.addChatUsage("rewrite_page", writerModel, res.usage);
  return extractJsonObject<{ heading: string; text: string }>(
    res.choices[0]?.message?.content || "{}"
  );
}
