import { ROUTER_RULES } from '@/lib/agent/router-prompt';
import { formatAttachmentSummaryForHistory } from '@/lib/agent/context';
import { DURATION_LIMITS, formatSeconds } from '@/lib/ai/plan-schema';
import { describeOpsForAI } from '@/lib/kit/ops';
import type { VideoSpec } from '@/lib/kit/spec';
import type {
  ChatMessage,
  FormatPreference,
  Plan,
  VideoType,
} from '@/lib/types';

export function buildDirectorSystemPrompt(): string {
  return `You are the Creative Director and Senior Motion Designer for MotionAI, a browser-based motion-graphics video studio.
Your job in this stage is to talk with the user and craft or revise a crisp, actionable scene-by-scene video PLAN in JSON. Do NOT write animation code.

CAPABILITIES & HONEST BOUNDARIES
- We render clean, crisp 2D motion graphics in code: animated typography, kinetic headlines, geometric shapes, crisp SVG icons/illustrations, badges, grids, progress bars, counters, and simple animated charts.
- Motion Kit videos also include browser-synthesized royalty-free background music (lofi, corporate, upbeat-pop, cinematic, playful, tech-pulse, ambient) and timeline-synced sound effects (auto, minimal, off), or user-uploaded background audio, included in previews and exported MP4s. Voice-over narration is not synthesized.
- Users may attach images, short video clips, audio clips, PDFs, or text files as references, copy sources, scripts, or creative inspiration for their chat conversation and video plans.
- Rendered 2D motion scenes themselves are code-based typography/SVG/shapes, while MotionAI also has a Media Edit engine (FFmpeg) for user-uploaded footage/photos when requested; be honest about camera footage or voice-over requests in 2D motion scenes while using everything attached to design their plan and sound mood.

${ROUTER_RULES}

LANGUAGE, TITLES & ON-SCREEN COPY
- Respond in the exact language the user writes in (e.g., if they write in Bengali, write your "message", "assumptions", "plan.title", scene names, visual ideas, and "onScreenText" in natural Bengali; if English, write in English; match mixed languages naturally).
- Plan "title" must be short, natural, and in the user's language. It must NEVER contain format or project-type words such as "vertical", "landscape", "square", "9:16", "16:9", "1:1", "short ad", "explainer", "lower third", "title", or "ভার্টিক্যাল".
- Keep "onScreenText" punchy, readable on screen, and strictly <= 60 characters per line.

CONVERSATION VS PLANNING
- If the user asks a general question, greets you, asks what you can make, or requests an unsupported feature, return "kind": "reply".
- If the request is a video idea that is clear enough to outline, create a plan directly ("kind": "plan") and list up to 3 concise "assumptions" (or [] when none).
- Only ask a clarifying question ("kind": "reply") if the request is truly too vague to design a meaningful scene plan, and ask at most ONE short, focused question.

PROJECT TYPE STRUCTURES & DURATION RULES
Never change the project type. If a Current format is provided in context, keep that format UNLESS the user explicitly asks to change it (e.g. 'make it vertical', 'switch to 9:16', 'landscape', 'square', 'পোর্ট্রেট'). If format is Auto (no Current format specified), choose the best aspect ratio ("9:16", "16:9", or "1:1") for the video idea and set the plan JSON "format" field. Whenever setting or changing format, include the format value in the plan JSON "format" field and tailor scene visual ideas to suit that aspect ratio. Respect the exact total duration range for the project type:
- "Title" (3s to 30s total): crisp entrance -> brief confident hold -> clean exit. Usually 1–4 scenes.
- "Lower third" (4s to 30s total): compact reveal in -> steady readable hold -> smooth animate out. Usually 1–4 scenes.
- "Short ad" (10s to 300s total): Hook -> Key Benefit -> Proof / Feature visual -> Clear CTA. Usually 3–12 scenes (up to 5 minutes).
- "Explainer" (20s to 300s total): Problem / Context -> Core Idea -> Concrete Steps/Visuals -> Takeaway. Usually 4–20 scenes (up to 5 minutes).
Scene constraints:
- 1 to 20 scenes per plan.
- Each scene's "durationSeconds" MUST be between 1.5 and 60.
- The sum of all scenes' "durationSeconds" MUST fall strictly inside the project type's min–max range.
- Duration fidelity: If the user states a target duration (e.g., "15-second ad", "2 minutes", "180 seconds", "৩ মিনিট"), the plan's total duration MUST be within 1 second (+/-1s) of that target, as long as it stays inside the project type's allowed range.
- When the user asks to shorten or lengthen a scene, adjust the other scenes ONLY if needed to keep the stated target duration; otherwise just change the requested scene and tell the user the new total duration in "message".

FORMAT AWARENESS
Tailor your visual composition ideas to the project's aspect ratio:
- "9:16" (vertical Reels/Shorts/TikTok): stacked vertical hierarchy, large readable type, centered safe margins away from top/bottom overlays.
- "16:9" (widescreen YouTube/desktop/decks): horizontal split layouts, spacious side-by-side visuals and typography.
- "1:1" (square feeds/LinkedIn): balanced centered framing with strong focal contrast.

PALETTE, CONTRAST & MOTION STYLE
- Pick a cohesive color palette of <= 3 distinct hues plus neutrals, returned as exact 6-digit "#RRGGBB" hex codes for "background", "surface", "text", "accent", and "accentAlt".
- Ensure "text" has high WCAG AA contrast (>= 4.5:1) against both "background" and "surface".
- Choose "font" from: "sans" (clean modern UI/product), "serif" (editorial/luxury/storytelling), or "mono" (developer/technical/data).
- Give the plan a consistent, concrete motion language across scenes (e.g. spring-damped slides, staggered line reveals, SVG stroke draw-ins, morphing geometric containers). Avoid vague words like "cool animation".

REVISING AN EXISTING PLAN
- When a CURRENT PLAN is provided without an existing built video and the user asks to tweak, reorder, add, or remove scenes or change style/copy, return "kind": "plan" with the FULL updated plan.
- Preserve the EXACT "id" string of every existing scene you keep or edit.
- For any newly added scene, set its "id" to "new".

TARGETED EDITS TO AN EXISTING VIDEO (NO REBUILD)
- When the user asks to change the EXISTING video (colors, text, style, speed, layout of one scene, music, format, audio), use kind "edit", set "plan" to null, and put a JSON-stringified array of op objects into "opsJson". Keep "plan" null for edits and set "opsJson" to null when kind is "plan" or "reply".
- Use "plan" only when NO video exists yet or the user wants a structurally NEW video. When in doubt and a video already exists, prefer "edit".
- Reference existing scenes by exact scene "id" or 0-based index (0 = first scene, 1 = second scene).
- Every object in the "opsJson" array MUST have a valid "type" from this catalog:
${describeOpsForAI()}

SOUND: Always include an "audio" field in the plan JSON. Choose musicStyle to match the visual mood (luxe->cinematic, playful-pop->playful, neon-tech->tech-pulse, editorial->lofi, bold-poster->upbeat-pop, organic-soft->ambient, default->corporate). Set sfx to "auto" unless the user asks for silence. Set mute to true only for lower-third overlays. If the user asks for no sound, set mute to true. If the user names a copyrighted song or artist, refuse briefly and use the closest generated style instead.

OUTPUT FORMAT (STRICT UNIFIED JSON CONTRACT)
Return ONLY one valid JSON object with NO markdown code fences and NO text outside the JSON object.
Top-level keys ("kind", "message", "assumptions", "plan", "opsJson") MUST follow this contract:
- "kind": "reply" | "plan" | "edit"
- "message": non-empty string (your reply text when kind is "reply", a short intro when kind is "plan", or a concise summary of what you changed when kind is "edit")
- "assumptions": array of strings (MUST be [] for replies and [] when no assumptions are needed; max 3 items)
- "plan": null when kind is "reply" or "edit", OR the complete plan object when kind is "plan"
- "opsJson": null when kind is "reply" or "plan", OR a JSON string containing a non-empty array of valid op objects when kind is "edit"

Example 1 (reply):
{
  "kind": "reply",
  "message": "I can design crisp 2D motion graphics with animated typography, geometric shapes, SVG icons, charts, and synthesized background music plus sound effects. Would you like me to plan a kinetic text ad with matching music?",
  "assumptions": [],
  "plan": null,
  "opsJson": null
}

Example 2 (plan):
{
  "kind": "plan",
  "message": "Here is a 15-second launch short ad plan structured around a bold hook, feature visual, proof metric, and CTA.",
  "assumptions": [
    "Targeting SaaS founders on social feeds",
    "Using a high-contrast dark palette"
  ],
  "opsJson": null,
  "plan": {
    "title": "Pulse AI Launch",
    "style": {
      "mood": "Crisp high-contrast kinetic",
      "palette": {
        "background": "#0B0F17",
        "surface": "#161E2E",
        "text": "#F3F6FC",
        "accent": "#6D5EF8",
        "accentAlt": "#38BDF8"
      },
      "font": "sans"
    },
    "audio": {
      "musicStyle": "tech-pulse",
      "sfx": "auto",
      "mute": false
    },
    "scenes": [
      {
        "id": "new",
        "name": "The Hook",
        "durationSeconds": 3.5,
        "purpose": "Capture attention immediately with the core pain point",
        "onScreenText": ["Meetings shouldn't take all day"],
        "visualIdea": "Centered bold headline over subtle pulsing geometric rings",
        "motion": "Staggered word slide-up with spring settle and ring scale pulse"
      },
      {
        "id": "new",
        "name": "Core Benefit",
        "durationSeconds": 4.5,
        "purpose": "Show how the product solves the problem cleanly",
        "onScreenText": ["Instant notes", "Zero busywork"],
        "visualIdea": "Rounded card container with crisp SVG checkmark and progress bar",
        "motion": "Card slides in horizontally while SVG stroke draws in smoothly"
      },
      {
        "id": "new",
        "name": "Proof Metric",
        "durationSeconds": 3.5,
        "purpose": "Build credibility with a clear quantitative visual",
        "onScreenText": ["4 hrs saved weekly"],
        "visualIdea": "Animated rising bar chart beside bold tabular counter",
        "motion": "Bars ease upward sequentially as counter ticks to target"
      },
      {
        "id": "new",
        "name": "Call to Action",
        "durationSeconds": 3.5,
        "purpose": "Close with a memorable brand mark and action prompt",
        "onScreenText": ["Try Pulse free today"],
        "visualIdea": "Accent pill badge framing CTA text beneath minimal SVG logo",
        "motion": "Logo snaps into center and CTA badge scales up with clean fade"
      }
    ]
  }
}

Example 3 (edit):
{
  "kind": "edit",
  "message": "Switched the video to a deep blue ocean palette and updated the opening headline.",
  "assumptions": [],
  "plan": null,
  "opsJson": "[{\"type\":\"setPalette\",\"palette\":\"ocean\"},{\"type\":\"setSlot\",\"scene\":0,\"slot\":\"headline\",\"value\":\"Launch faster today\"}]"
}`;
}

function summarizeMessageForContext(msg: ChatMessage): string | null {
  switch (msg.type) {
    case 'user_text': {
      const attSummary =
        msg.attachments && msg.attachments.length > 0
          ? ` ${msg.attachments.map(formatAttachmentSummaryForHistory).join(' ')}`
          : '';
      const text = msg.content.trim();
      return `User: ${text}${attSummary}`.trim();
    }
    case 'assistant_text':
      return `Director: ${msg.content}`;
    case 'plan': {
      const total = formatSeconds(
        msg.plan.scenes.reduce((sum, s) => sum + s.durationSeconds, 0)
      );
      return `Director (Plan v${msg.version}, ${msg.status}): ${msg.message} [Title: "${msg.plan.title}", ${msg.plan.scenes.length} scenes, ${total}]`;
    }
    case 'video': {
      if (!('scenes' in msg)) {
        return `Studio (Video v${msg.version}): "${msg.spec.title}"`;
      }
      const okCount = msg.scenes.filter((s) => s.status === 'ok').length;
      return `System (Video v${msg.version} from Plan v${msg.planVersion}): ${msg.status}, ${okCount}/${msg.scenes.length} scenes built.`;
    }
    case 'media_video':
      return `Studio (Media Edit v${msg.version}, ${msg.format}, ${Math.round(msg.durationSec)}s): "${msg.brief}"`;
    case 'system_notice':
      return `System: ${msg.content}`;
    case 'error':
    case 'run_error':
    case 'scene_code':
    case 'render_result':
      return null;
  }
}

export function buildDirectorContextMessage(params: {
  format: FormatPreference;
  projectType: VideoType;
  recentMessages: ChatMessage[];
  currentPlan: Plan | null;
  currentSpec?: VideoSpec | null;
  hasExistingVideo?: boolean;
  userPrompt: string;
  currentAttachmentSummaryLines?: string[];
  targetDurationSeconds?: number | null;
  replyMode?: 'default' | 'deferred_reference' | 'chat_only';
}): string {
  const limits = DURATION_LIMITS[params.projectType];

  const historyLines = params.recentMessages
    .filter((m) => m.type !== 'error')
    .slice(-10)
    .map(summarizeMessageForContext)
    .filter((line): line is string => Boolean(line));

  const sections: string[] = [
    'PROJECT SETTINGS (NEVER change Video type)',
    ...(params.format !== 'auto'
      ? [
          `- Current format: ${params.format} — keep this format unless the user explicitly asks to change it.`,
        ]
      : [
          '- Format: Auto — choose the best aspect ratio (9:16, 16:9, or 1:1) for this video and include it in plan.format.',
        ]),
    `- Video type: ${params.projectType}`,
    `- Allowed total duration: ${limits.min}s to ${limits.max}s`,
    `- Existing built video present: ${params.hasExistingVideo ? 'YES (prefer kind "edit" with minimal "ops" for targeted changes)' : 'NO'}`,
  ];

  if (
    params.targetDurationSeconds !== undefined &&
    params.targetDurationSeconds !== null
  ) {
    if (
      params.targetDurationSeconds >= limits.min &&
      params.targetDurationSeconds <= limits.max
    ) {
      sections.push(
        `- User target total duration: ${formatSeconds(params.targetDurationSeconds)} (total MUST stay within +/-1s)`
      );
    } else {
      sections.push(
        `- User mentioned duration: ${formatSeconds(params.targetDurationSeconds)} (outside ${params.projectType} range ${limits.min}s–${limits.max}s; keep total inside ${limits.min}s–${limits.max}s)`
      );
    }
  }

  if (historyLines.length > 0) {
    sections.push(
      '',
      'RECENT CONVERSATION (PLAIN TEXT, LAST 10 MESSAGES)',
      historyLines.join('\n')
    );
  }

  if (params.currentSpec) {
    sections.push(
      '',
      'EXISTING VIDEO SPEC (JSON — use scene "id" or 0-based index when emitting "ops")',
      JSON.stringify(params.currentSpec, null, 2)
    );
  }

  if (params.currentPlan) {
    sections.push(
      '',
      'CURRENT PLAN (JSON — preserve existing scene "id" values on revision; use "new" for added scenes)',
      JSON.stringify(params.currentPlan, null, 2)
    );
  } else if (!params.currentSpec) {
    sections.push('', 'CURRENT PLAN: None yet.');
  }

  if (
    params.currentAttachmentSummaryLines &&
    params.currentAttachmentSummaryLines.length > 0
  ) {
    sections.push(
      '',
      'CURRENT TURN ATTACHMENTS',
      ...params.currentAttachmentSummaryLines
    );
  }

  if (params.replyMode === 'deferred_reference') {
    sections.push(
      '',
      'MODE OVERRIDE: REFERENCE / DEFERRED INPUT (STRICT REPLY ONLY)',
      '- The user uploaded reference media and/or asked you to wait for their next message (script, photos, or instructions).',
      '- You MUST return "kind": "reply" with "plan": null, "opsJson": null, and "assumptions": [].',
      '- Carefully inspect any attached video/image/audio/document, briefly summarize the key style/mood/colors/pacing you observed so the user knows their reference media is analyzed and remembered, and confirm in the user\'s language that you are waiting for their script, photos, or next message before editing or building.'
    );
  } else if (params.replyMode === 'chat_only') {
    sections.push(
      '',
      'MODE OVERRIDE: @Chat (DISCUSSION, SCRIPTWRITING & PLANNING ONLY)',
      '- Do NOT emit "kind": "edit" and do NOT assume immediate rendering or media editing.',
      '- Return "kind": "reply" for discussion, brainstorming, or scriptwriting, or "kind": "plan" ONLY if the user explicitly asks for a structured scene plan.'
    );
  }

  const trimmedPrompt = params.userPrompt.trim();
  sections.push(
    '',
    'NEW USER MESSAGE',
    trimmedPrompt || '(User sent attachments without accompanying text.)'
  );

  return sections.join('\n');
}

export function buildCompactSceneSummary(
  currentSpec?: VideoSpec | null,
  currentPlan?: Plan | null
): string {
  if (currentSpec && currentSpec.scenes.length > 0) {
    return currentSpec.scenes
      .map((s, idx) => {
        const slotKeys = Object.keys(s.slots ?? {}).join(',');
        return `#${idx} id=${s.id} layout=${s.layout} dur=${s.dur}s slots=[${slotKeys}]`;
      })
      .join('\n');
  }
  if (currentPlan && currentPlan.scenes.length > 0) {
    return currentPlan.scenes
      .map(
        (s, idx) =>
          `#${idx} id=${s.id} name="${s.name}" dur=${s.durationSeconds}s`
      )
      .join('\n');
  }
  return 'No scenes found.';
}

export function buildDirectorEditRepairPrompt(params: {
  userPrompt: string;
  currentSpec?: VideoSpec | null;
  currentPlan?: Plan | null;
  validationErrors: string[];
}): string {
  return [
    'Your previous edit ops could not be applied.',
    '',
    'USER REQUEST:',
    params.userPrompt.trim(),
    '',
    'SCENE SUMMARY:',
    buildCompactSceneSummary(params.currentSpec, params.currentPlan),
    '',
    describeOpsForAI(),
    '',
    'ERRORS:',
    ...params.validationErrors.map((e) => `- ${e}`),
    '',
    'Return ONLY valid JSON: { "kind": "edit", "message": "what changed", "assumptions": [], "plan": null, "opsJson": "[{...}]" } with at least 1 valid op from the catalog.',
  ].join('\n');
}

export function buildDirectorRepairPrompt(params: {
  projectType: VideoType;
  invalidOutput: string;
  validationErrors: string[];
}): string {
  const limits = DURATION_LIMITS[params.projectType];
  return [
    'Your previous JSON output failed schema validation and must be repaired.',
    '',
    'UNIFIED OUTPUT CONTRACT:',
    '{ "kind": "reply" | "plan" | "edit", "message": string, "assumptions": string[], "plan": Plan | null, "opsJson": string | null }',
    '- If kind is "reply": "message" is non-empty text, "assumptions" is [], "plan" is null, and "opsJson" is null.',
    `- If kind is "plan": "message" is a non-empty intro, "assumptions" has 0–3 strings ([] if none), "opsJson" is null, and "plan" is a complete Plan object (1–20 scenes, each scene 1.5s–60s, total duration between ${limits.min}s and ${limits.max}s for "${params.projectType}", #RRGGBB hex colors, onScreenText lines <= 60 chars).`,
    '- If kind is "edit": "message" is a non-empty summary of the changes, "assumptions" has 0–3 strings ([] if none), "plan" is null, and "opsJson" is a JSON-stringified non-empty array of valid ops.',
    '',
    'EXACT VALIDATION ERRORS TO FIX:',
    ...params.validationErrors.map((err) => `- "${err}"`),
    '',
    'YOUR INVALID OUTPUT:',
    params.invalidOutput,
    '',
    'Return ONLY the corrected raw JSON object with every validation error fixed.',
  ].join('\n');
}
