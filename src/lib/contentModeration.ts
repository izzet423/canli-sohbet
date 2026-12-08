export const MODERATION_BLOCKED_NOTICE =
  'Kənar link və reklam xarakterli məzmun sistem tərəfindən avtomatik silindi.';

const VALID_PULTOK_URL_REGEX =
  /(^|[\s(,;:])(?:https?:\/\/)?(?:www\.)?pultok\.com(?:[/?#][^\s)]*)?(?=$|[\s),.!?;:])/gi;

const EXTERNAL_LINK_PATTERNS: RegExp[] = [
  /https?:\/\//i,
  /\bwww\./i,
  /\bt\.me\b\/?/i,
  /\bwa\.me\b\/?/i,
  /instagram\.com/i,
  /tiktok\.com/i,
  /youtube\.com/i,
  /youtu\.be/i,
  /\.(?:com|az|ru|net|org)(?=$|[^a-z0-9])/i,
];

const AD_KEYWORDS_PATTERNS: RegExp[] = [
  /\breklam\p{L}*/iu,
  /\bpromo\s*kod\p{L}*/iu,
  /\bpromokod\p{L}*/iu,
  /\bendirim\s*kodu\b/iu,
  /\bkupon\s*kodu\b/iu,
  /\bsat[ıi]l[ıi]r\b/iu,
  /\bsat[ıi]ram\b/iu,
  /\bt[əe]cili\s+sat[ıi]l[ıi]r\b/iu,
  /\bsifari[şs](?:l[əe]|l[əe]r|iniz)?\b/iu,
  /\bonlayn\s+sat[ıi][şs]\b/iu,
  /\bonline\s+ma[ğg]aza\b/iu,
  /\bma[ğg]azam[ıi]z\b/iu,
  /\bwhatsapp(?:\s+qrup\p{L}*|\s+kanal\p{L}*|\s*[:\-]|\s+yaz\p{L}*|\s+nömrə\p{L}*)\b/iu,
  /\bvatsap\b/iu,
  /\btelegram\s+(?:kanal\p{L}*|qrup\p{L}*|bot\p{L}*)\b/iu,
  /\b(?:abun[əe]|abune)\s+ol(?:un)?\b/iu,
  /\bkanal[ıi]ma\s+(?:abun[əe]|keç|bax)\b/iu,
  /\bbio(?:da|dak[ıi])\s+link\b/iu,
  /\b(?:1xbet|mostbet|pin-?up|fastloto|kazino|casino)\b/iu,
  /\bs[əe]rmay[əe]\s+yat[ıi]r\p{L}*/iu,
  /\byat[ıi]r[ıi]m\s+et\b/iu,
  /\bfaydas[ıi]z\s+kredit\b|\bfaizsiz\s+kredit\b|\bkredit\s+verilir\b/iu,
  /\b[əe]laq[əe]\s+n[öo]mr[əe]si\b/iu,
  /\bqiym[əe]ti\s+dm\b|\bdirekt[əe]\s+yaz[ıi]n\b/iu,
];

function stripAllowedPultokLinks(input: string): string {
  return input.replace(VALID_PULTOK_URL_REGEX, '$1 ');
}

export function containsExternalLinkOrAd(text?: string | null): boolean {
  if (!text || !text.trim()) return false;

  const cleaned = stripAllowedPultokLinks(text);

  if (EXTERNAL_LINK_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    return true;
  }

  if (AD_KEYWORDS_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    return true;
  }

  return false;
}

export function hasBlockedContentInFields(
  fields: Array<string | undefined | null>,
  isExemptAdmin: boolean
): boolean {
  if (isExemptAdmin) return false;
  return fields.some((field) => containsExternalLinkOrAd(field));
}
