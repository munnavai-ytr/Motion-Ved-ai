import type { Plan } from '@/lib/types';

export const BUILD_INTENT_PATTERNS: readonly string[] = [
  'make a video',
  'build it',
  'build the video',
  'build',
  'go',
  'go ahead',
  'ok',
  'yes',
  'yes, build',
  'start',
  'create it',
  'do it',
  'create video',
  'create the video',
  'build now',
  "let's build",
  'lets build',
  "let's go",
  'lets go',
  'make it',
  'make the video',
  'run it',
  'execute',
  'proceed',
  'confirm',
  'approve',
  'done',
  'perfect',
  'great',
  'sounds good',
  "that's good",
  'thats good',
  'looks good',
  'বানাও',
  'শুরু করো',
  'চালাও',
  'ঠিক আছে',
  'হ্যাঁ',
  'করো',
  'করে দাও',
  'তৈরি করো',
  'শুরু',
  'এগিয়ে যাও',
  'ঠিক',
  'বানিয়ে দাও',
  'হয়ে গেলো',
  'ভালো',
  'ওকে',
];

const BUILD_INTENT_SET = new Set<string>(BUILD_INTENT_PATTERNS);

const BUILD_INTENT_PREFIX_SET = new Set<string>([
  'build',
  'create',
  'make',
  'run',
  'go',
  'yes',
  'ok',
  'okay',
  'sure',
  'fine',
  'start',
  'proceed',
  'করো',
  'বানাও',
  'শুরু',
  'হ্যাঁ',
  'ঠিক',
]);

const SAFE_BUILD_QUALIFIERS = new Set<string>([
  'it',
  'this',
  'that',
  'now',
  'please',
  'pls',
  'ahead',
  'the',
  'a',
  'video',
  'build',
  'go',
  'start',
  'on',
  'yes',
  'ok',
  'okay',
  'sure',
  'করো',
  'দাও',
  'যাও',
  'এটা',
  'ভিডিও',
  'ভিডিওটা',
  'এখন',
  'ঠিক',
  'আছে',
  'হ্যাঁ',
]);

const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯';

export function normalizeDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => String(BENGALI_DIGITS.indexOf(d)));
}

const EXPLICIT_DEFERRAL_EN_RE =
  /(?<![\p{L}\p{M}\p{N}_])(?:wait\s+(?:for|until|a\s+(?:sec|second|min|minute|moment|bit)|pls|please)|wait\s+for\s+(?:my\s+|the\s+)?next\s+message|(?:in|on)\s+(?:my\s+|the\s+)?next\s+message|next\s+message|hold\s+on|hold\s+off|stand\s*by|don['’]?t\s+(?:edit|build|make|create|start|render|process)(?:\s+(?:it|this|yet|now|anything))?|do\s+not\s+(?:edit|build|make|create|start|render|process)(?:\s+(?:it|this|yet|now|anything))?|not\s+yet|edit\s+later|later\s+i['’]?ll|i['’]?ll\s+send|will\s+send\s+(?:the\s+)?(?:script|photos?|clips?|images?|audio|voice|rest|more)|just\s+(?:a\s+)?reference|only\s+(?:a\s+|for\s+|as\s+(?:a\s+)?)?reference|reference\s+only|keep\s+(?:this|it)\s+(?:as\s+)?reference|remember\s+this)(?![\p{L}\p{M}\p{N}_])/iu;

const EXPLICIT_DEFERRAL_BN_RE =
  /(?:পরের\s*মেসেজ(?:ে|এ)?|পরবর্তী\s*মেসেজ(?:ে|এ)?|নেক্সট\s*মেসেজ(?:ে|এ)?|পরের\s*বার|অপেক্ষা\s*কর(?:ো|ুন|েন)?|ওয়েট\s*কর(?:ো|ুন|েন)?|দাঁড়া(?:ও|ন)|থাম(?:ো|ুন)|এখন(?:ই|ো)?\s*(?:এডিট|বানা|তৈরি)\s*(?:কর(?:ো|বা|বেন|িস)|হবে)\s*না|(?:এডিট|বানা|তৈরি)\s*(?:কর(?:ো|বা|বেন|িস)|কইরো)\s*না|বানাইও\s*না|এখন\s*না|পরে\s*(?:পাঠাব|দিব|দিচ্ছি|দেব|বলব|এডিট)|শুধু\s*(?:একটা\s*)?রেফারেন্স|কেবল\s*রেফারেন্স|মনে\s*রাখ(?:ো|ুন)|দেখে\s*রাখ(?:ো|ুন)|সেভ\s*রাখ(?:ো|ুন))/u;

const REFERENCE_UPLOAD_PHRASE_EN_RE =
  /(?<![\p{L}\p{M}\p{N}_])(?:reference\s+(?:video|clip|footage|photo|image|audio|track)|(?:for|as\s+(?:a\s+)?)\s*reference)(?![\p{L}\p{M}\p{N}_])/iu;

const REFERENCE_UPLOAD_PHRASE_BN_RE =
  /(?:রেফারেন্স\s*(?:ভিডিও|ক্লিপ|ফটো|ছবি|অডিও)|রেফারেন্স\s*হিসেবে|রেফারেন্সের\s*জন্য)/u;

/**
 * Matches explicit phrases asking the assistant to wait for future input,
 * defer editing, or treat uploads strictly as reference-only without building yet.
 */
export function hasExplicitDeferralIntent(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return (
    EXPLICIT_DEFERRAL_EN_RE.test(trimmed) ||
    EXPLICIT_DEFERRAL_BN_RE.test(trimmed)
  );
}

/**
 * Matches phrases describing an uploaded clip/photo as a reference asset
 * (e.g. "reference video", "রেফারেন্স ভিডিও").
 */
export function hasReferenceUploadPhrase(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return (
    REFERENCE_UPLOAD_PHRASE_EN_RE.test(trimmed) ||
    REFERENCE_UPLOAD_PHRASE_BN_RE.test(trimmed)
  );
}

export function hasDeferredOrReferenceIntent(text: string): boolean {
  return hasExplicitDeferralIntent(text) || hasReferenceUploadPhrase(text);
}

/**
 * Parses an explicit target duration (seconds and/or minutes, EN & BN) from user text,
 * clamped to [minSeconds, maxSeconds] (default max 300s / 5 minutes).
 */
export function parseTargetDurationSeconds(
  text: string,
  maxSeconds = 300,
  minSeconds = 1
): number | null {
  const cleaned = normalizeDigits(text)
    .replace(
      /\b(?:by|plus|minus)\s+\d+(?:\.\d+)?\s*(?:seconds?|secs?|s|minutes?|mins?|min|m(?![a-zA-Z]))/gi,
      ' '
    )
    .replace(
      /(?:scene|সিন)\s*\d+\s*(?:to|at|for|=|:)?\s*\d+(?:\.\d+)?\s*(?:seconds?|secs?|s(?![a-zA-Z])|সেকেন্ড(?:ের)?)/gi,
      ' '
    );

  // Compound minutes + seconds e.g. "2 min 30 sec", "2m 30s", "২ মিনিট ৩০ সেকেন্ড"
  const compoundMatch =
    /(\d+(?:\.\d+)?)\s*(?:-|\s)*(?:minutes?|mins?|min|m(?![a-zA-Z])|মিনিট(?:ের)?)\s*(?:and|ও|আর)?\s*(\d+(?:\.\d+)?)\s*(?:-|\s)*(?:seconds?|secs?|s(?![a-zA-Z])|সেকেন্ড(?:ের)?)/iu.exec(
      cleaned
    );
  if (compoundMatch) {
    const mins = Number(compoundMatch[1]);
    const secs = Number(compoundMatch[2]);
    if (Number.isFinite(mins) && Number.isFinite(secs)) {
      const total = mins * 60 + secs;
      if (total > 0) {
        return Math.max(
          minSeconds,
          Math.min(maxSeconds, Math.round(total * 10) / 10)
        );
      }
    }
  }

  let lastSeconds: number | null = null;
  const minRegex =
    /(\d+(?:\.\d+)?)\s*(?:-|\s)*(?:minutes?|mins?|min|m(?![a-zA-Z])|মিনিট(?:ের)?)(?![\p{L}\p{M}\p{N}_])/giu;
  for (const match of cleaned.matchAll(minRegex)) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val > 0) {
      lastSeconds = val * 60;
    }
  }

  const secRegex =
    /(\d+(?:\.\d+)?)\s*(?:-|\s)*(?:seconds?|secs?|s(?![a-zA-Z])|সেকেন্ড(?:ের)?)(?![\p{L}\p{M}\p{N}_])/giu;
  for (const match of cleaned.matchAll(secRegex)) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val > 0) {
      lastSeconds = val;
    }
  }

  if (lastSeconds === null || !Number.isFinite(lastSeconds) || lastSeconds <= 0) {
    return null;
  }
  return Math.max(
    minSeconds,
    Math.min(maxSeconds, Math.round(lastSeconds * 10) / 10)
  );
}

/**
 * Checks whether a user message is a direct build/go-ahead command for an
 * existing active plan. Avoids false positives on questions, edit prompts
 * such as "make it blue", or deferred/reference-only requests.
 */
export function isBuildIntent(
  text: string,
  lastActivePlan: Plan | null
): boolean {
  if (!lastActivePlan) {
    return false;
  }
  if (text.includes('?') || text.includes('？')) {
    return false;
  }
  if (hasDeferredOrReferenceIntent(text)) {
    return false;
  }
  const normalized = text
    .trim()
    .toLowerCase()
    .replace(/[.!,।!?…\s]+$/g, '')
    .trim();
  if (!normalized) {
    return false;
  }
  if (BUILD_INTENT_SET.has(normalized)) {
    return true;
  }

  const words = normalized
    .split(/\s+/)
    .map((w) => w.replace(/^,+|,+$/g, ''))
    .filter((w) => w.length > 0);
  if (words.length === 0 || words.length > 4) {
    return false;
  }

  const firstWord = words[0];
  if (!BUILD_INTENT_PREFIX_SET.has(firstWord)) {
    return false;
  }

  return words.slice(1).every((word) => SAFE_BUILD_QUALIFIERS.has(word));
}

export function isBengaliText(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

const PURE_GREETING_RE =
  /^(?:hi|hello|hey|yo|sup|hii+|helo+|good morning|good afternoon|good evening|salam|assalamu\s*alaikum|nomoshkar|নমস্কার|হ্যালো|হ্যালোও*|হাই|সালাম|আসসালামু\s*আলাইকুম|কেমন আছ|ধন্যবাদ|সুপ্রভাত)[!.,।\s]*$/iu;

export function isPureGreeting(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.includes('?') || trimmed.includes('？')) {
    return false;
  }
  const normalized = trimmed.replace(/[!.,।\s]+$/g, '').trim();
  if (!normalized) {
    return false;
  }
  return PURE_GREETING_RE.test(normalized);
}

export function buildLocalGreetingReply(text: string): string {
  if (isBengaliText(text)) {
    return 'হাই! কী ধরনের ভিডিও বানাতে চান বলুন, অথবা ক্লিপ ও ছবি অ্যাটাচ করুন—আমি এডিট করে দেব।';
  }
  return 'Hi! Tell me what video to make, or attach clips and photos and I will edit them.';
}
