import { describe, expect, it } from 'vitest';
import { checkVoiceTranscript } from '../scripts/voice-transcript';

describe('voice transcript verification', () => {
  it('ignores performance tags, punctuation and case in the intended speech', () => {
    expect(() => checkVoiceTranscript(
      '[low, gravelly] Yeah, it worked! [short pause] Good boy, SPARK!',
      'Yeah, it worked. Good boy, Spark.',
    )).not.toThrow();
    expect(() => checkVoiceTranscript('…Who’s “Engineer”?', "Who's Engineer?")).not.toThrow();
  });

  it.each([
    'Yeah, yeah, it worked. Good boy, Spark.',
    'Yeah, it worked. Good boy.',
    'Yeah, it worked. Good work, Spark.',
    'Yeah, it worked. [gravelly] Good boy, Spark.',
    'Good boy, Spark. Yeah, it worked.',
    '',
  ])('rejects a changed or empty reading (%j)', (transcript) => {
    expect(() => checkVoiceTranscript('Yeah, it worked! Good boy, Spark!', transcript))
      .toThrow('Voice transcript mismatch.');
  });

  it('accepts a declared alternate spelling without dropping the intended text', () => {
    const line = 'Pod two-oh-seven reports an unscheduled wake.';
    const alternate = 'Pod 207 reports an unscheduled wake.';
    expect(() => checkVoiceTranscript(line, alternate, alternate)).not.toThrow();
    expect(() => checkVoiceTranscript(line, line, alternate)).not.toThrow();
    expect(() => checkVoiceTranscript(line, 'Pod 208 reports an unscheduled wake.', alternate)).toThrow();
  });
});
