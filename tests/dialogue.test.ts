import { describe, it, expect } from 'vitest';
import { Dialogue, type Line } from '../src/game/dialogue';

/** a sink that records what was said and cut; `voice` simulates a TTS clip of fixed length */
function rig(voiceLen = 0) {
  const said: string[] = [], cut: string[] = [];
  let voiceLeft = 0;
  const d = new Dialogue({
    start: (l: Line) => { said.push(l.text); voiceLeft = voiceLen; return voiceLen > 0; },
    end: (l, c) => { if (c) cut.push(l.text); voiceLeft = 0; },
    voiceBusy: () => voiceLeft > 0,
  });
  const run = (s: number, step = 0.05) => { for (let t = 0; t < s; t += step) { voiceLeft -= step; d.update(step); } };
  return { d, said, cut, run };
}

describe('dialogue director', () => {
  it("the player's lines are story: a conversation plays in order and an urgent call-out waits for him to finish", () => {
    const { d, said, cut, run } = rig(2);
    d.say('spark', 'Engineer? Can you hear me?', { priority: 'story' });
    d.say('player', '…Yeah. I hear you.');
    d.say('halcyon', 'Please remain still.');
    run(2.5);
    d.say('spark', 'Drone — left!', { priority: 'urgent', maxWait: 10 });
    run(12);
    expect(said).toEqual(['Engineer? Can you hear me?', '…Yeah. I hear you.', 'Drone — left!', 'Please remain still.']);
    expect(cut).toEqual([]);
  });

  it('keeps a pause after the line before it ends, however long that line ran', () => {
    for (const voice of [2, 6]) {
      const { d, said, run } = rig(voice);
      d.say('spark', 'first', { priority: 'story' });
      d.say('player', 'second', { pause: 1.5 });
      run(voice + 1.2); expect(said).toEqual(['first']);
      run(0.6); expect(said).toEqual(['first', 'second']);
    }
  });

  it('plays lines in order, one at a time', () => {
    const { d, said, run } = rig();
    d.say('spark', 'one'); d.say('spark', 'two');
    run(0.1); expect(said).toEqual(['one']);
    run(4); expect(said).toEqual(['one', 'two']);
  });

  it('drops a hint that went stale while it waited (the wrench is already in hand)', () => {
    const { d, said, run } = rig();
    let hasWrench = false;
    d.say('halcyon', 'Pod two-oh-seven reports an unscheduled wake. Please remain still.');
    d.say('spark', 'Grab the wrench.', { valid: () => !hasWrench, maxWait: Infinity });
    run(1); hasWrench = true; run(10);
    expect(said).toEqual(['Pod two-oh-seven reports an unscheduled wake. Please remain still.']);
  });

  it('cuts a line that goes stale while it is playing', () => {
    const { d, said, cut, run } = rig();
    let done = false;
    d.say('spark', 'Hold to charge a thermal shock — it freezes whatever it hits.', { valid: () => !done });
    run(1); done = true; run(0.2);
    expect(said.length).toBe(1); expect(cut.length).toBe(1); expect(d.current).toBeNull();
  });

  it('lets a line marked `finish` run to its end once it has started, and still drops it if it goes stale first', () => {
    const { d, said, cut, run } = rig(3);
    let pulled = false;
    d.say('spark', 'Pull the lever.', { valid: () => !pulled, finish: true });
    run(1); pulled = true; run(1);
    expect(d.current?.text).toBe('Pull the lever.');
    d.say('spark', 'Too late to matter.', { valid: () => !pulled, finish: true });
    run(4);
    expect(said).toEqual(['Pull the lever.']);
    expect(cut).toEqual([]);
  });

  it('says the `instead` line when the original went stale before it started', () => {
    const { d, said, run } = rig();
    let awake = false;
    d.say('spark', 'Your coolant has failed.', { priority: 'story', valid: () => !awake });
    d.say('spark', 'Break the glass yourself.', { priority: 'story', valid: () => !awake, instead: { text: 'Or that. That works.' } });
    d.say('halcyon', 'Pod reports an unscheduled wake.'); // queued after the glass breaks
    run(1); awake = true; run(12);
    expect(said).toEqual(['Your coolant has failed.', 'Or that. That works.', 'Pod reports an unscheduled wake.']);
  });

  it('expires hints that waited too long behind other talk', () => {
    const { d, said, run } = rig();
    d.say('halcyon', 'A long, slow, deliberate line from the station AI that takes many seconds to read through.');
    d.say('spark', 'Late tip.', { maxWait: 2 });
    run(15);
    expect(said).not.toContain('Late tip.');
  });

  it('lets urgent call-outs jump the queue and interrupt an idle hint', () => {
    const { d, said, cut, run } = rig();
    d.say('spark', 'Some idle tip about the scenery that is not important at all.');
    run(0.5);
    d.say('spark', 'Shields are down — hit it!', { priority: 'urgent' });
    run(0.5);
    expect(cut).toEqual(['Some idle tip about the scenery that is not important at all.']);
    expect(said.at(-1)).toBe('Shields are down — hit it!');
  });

  it('never interrupts story with urgent lines, but plays them next', () => {
    const { d, said, cut, run } = rig();
    d.say('halcyon', 'Story beat.');
    d.say('spark', 'tip');
    run(0.5);
    d.say('spark', 'Urgent!', { priority: 'urgent', maxWait: 5 });
    run(4);
    expect(cut).toEqual([]);
    expect(said).toEqual(['Story beat.', 'Urgent!']);
  });

  it('honours key cooldowns and play limits', () => {
    const { d, said, run } = rig();
    const tip = () => d.say('spark', "It's frozen!", { key: 'frozen', cooldown: 10, limit: 2, priority: 'urgent' });
    tip(); run(4); tip(); run(4); // second is inside the cooldown
    expect(said.length).toBe(1);
    run(10); tip(); run(4); run(12); tip(); run(4);
    expect(said.length).toBe(2);
  });

  it('runs `after` delays on its own clock (so they pause with the game)', () => {
    const { d, said, run } = rig();
    d.say('halcyon', 'Noted.', { after: 2 });
    run(1.9); expect(said).toEqual([]);
    // paused: no updates, so nothing happens however much real time passes
    run(0.3); expect(said).toEqual(['Noted.']);
  });

  it('waits for the voice to finish when one is playing', () => {
    const { d, said, run } = rig(6);
    d.say('spark', 'short'); d.say('spark', 'next');
    run(4); expect(said).toEqual(['short']);
    run(3); expect(said).toEqual(['short', 'next']);
  });

  it('flush drops pending hints but keeps story', () => {
    const { d, said, cut, run } = rig();
    d.say('spark', 'hint a'); d.say('spark', 'hint b'); d.say('halcyon', 'story');
    run(0.1); // the story line outranks the hints, so it is already playing
    d.flush('story');
    run(10);
    expect(said).toEqual(['story']);
    expect(cut).toEqual([]);
  });

  it('ignores a line already queued or playing', () => {
    const { d, said, run } = rig();
    d.say('spark', 'same'); d.say('spark', 'same');
    run(8);
    expect(said).toEqual(['same']);
  });
});

describe('dialogue scenes (groups)', () => {
  it('counts a scene\'s lines, and cut() ends the scene at once: the line playing and every one queued', () => {
    const { d, said, cut, run } = rig(3);
    d.say('spark', 'The board.', { group: 'g1', priority: 'story' });
    d.say('spark', 'Fourteen seventy-two.', { group: 'g1', priority: 'story' });
    d.say('halcyon', 'Unrelated.');
    run(0.1);
    expect(d.pending('g1')).toBe(2);
    d.cut('g1');
    expect(d.pending('g1')).toBe(0);
    expect(cut).toEqual(['The board.']);
    run(6);
    expect(said).toEqual(['The board.', 'Unrelated.']);
  });
  it('cut() of a scene not playing leaves the current line alone', () => {
    const { d, cut, run } = rig(3);
    d.say('spark', 'Other talk.');
    d.say('spark', 'Later.', { group: 'g2', after: 5 });
    run(0.1); d.cut('g2');
    expect(cut).toEqual([]); expect(d.current?.text).toBe('Other talk.');
  });
  it('onStart fires as the line starts, not when it is queued', () => {
    const { d, run } = rig(1);
    let fired = 0;
    d.say('spark', 'First.');
    d.say('spark', 'Cue.', { onStart: () => fired++ });
    run(0.1); expect(fired).toBe(0);
    run(3); expect(fired).toBe(1);
  });
});
