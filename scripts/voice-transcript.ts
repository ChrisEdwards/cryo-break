function spokenWords(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/['‘’]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu)?.join(' ') ?? '';
}

export function checkVoiceTranscript(performance: string, transcript: string, alternateSpelling?: string): void {
  const expected = performance.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  const heard = spokenWords(transcript);
  if (heard && (heard === spokenWords(expected) || (alternateSpelling && heard === spokenWords(alternateSpelling)))) return;

  const alternative = alternateSpelling ? `\nAlso accepted: ${alternateSpelling}` : '';
  throw new Error(`Voice transcript mismatch.\nExpected: ${expected}${alternative}\nHeard: ${transcript.trim() || '(no speech detected)'}`);
}
