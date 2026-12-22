/**
 * Transliterates Latin/English text (e.g. Indian guest names) to Devanagari
 * using the Google Input Tools endpoint (itc=hi-t-i0-und).
 *
 * Results should be saved in the workspace JSON so the API is only called when
 * a user creates or edits a name — never during viewing or rendering.
 */
export interface TransliterationResult {
  primary: string;
  suggestions: string[];
}

type GoogleInputToolsResponse = [
  string,
  Array<[string, string[], unknown?, unknown?]>,
];

export async function transliterateToDevanagari(
  text: string,
  signal?: AbortSignal
): Promise<TransliterationResult | null> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { primary: '', suggestions: [] };
  }

  // If the text already contains only Devanagari/non-Latin characters (no A-Z), skip API call
  if (!/[a-zA-Z]/.test(trimmed)) {
    return { primary: trimmed, suggestions: [] };
  }

  const url = `https://inputtools.google.com/request?text=${encodeURIComponent(trimmed)}&itc=hi-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Transliteration failed (${response.status})`);
  }

  const data = (await response.json()) as GoogleInputToolsResponse;
  if (!Array.isArray(data) || data[0] !== 'SUCCESS' || !Array.isArray(data[1])) {
    return null;
  }

  const segments = data[1];
  if (segments.length === 0) {
    return null;
  }

  // Build the primary phrase by taking the top candidate for each segment
  const primaryParts: string[] = [];
  const candidateSets: string[][] = [];

  for (const seg of segments) {
    const original = typeof seg[0] === 'string' ? seg[0] : '';
    const candidates = Array.isArray(seg[1])
      ? seg[1].filter((c): c is string => typeof c === 'string' && c.length > 0)
      : [];
    if (candidates.length > 0) {
      primaryParts.push(candidates[0]);
      candidateSets.push(candidates);
    } else if (original) {
      primaryParts.push(original);
      candidateSets.push([original]);
    }
  }

  const primary = primaryParts.join(' ').replace(/\s+/g, ' ').trim();
  const seen = new Set<string>();
  const suggestions: string[] = [];

  const addSuggestion = (s: string) => {
    const clean = s.replace(/\s+/g, ' ').trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      suggestions.push(clean);
    }
  };

  addSuggestion(primary);

  // If single segment, include all its candidates directly
  if (candidateSets.length === 1) {
    for (const c of candidateSets[0]) {
      addSuggestion(c);
    }
  } else {
    // For multi-word names, generate a few useful alternative full-phrase combos
    // by swapping one word at a time to its alternate candidate (up to 5 total)
    for (let segIdx = 0; segIdx < candidateSets.length; segIdx++) {
      const alts = candidateSets[segIdx];
      for (let altIdx = 1; altIdx < alts.length && suggestions.length < 5; altIdx++) {
        const combo = primaryParts.map((p, i) => (i === segIdx ? alts[altIdx] : p));
        addSuggestion(combo.join(' '));
      }
      if (suggestions.length >= 5) break;
    }
  }

  return { primary, suggestions };
}
