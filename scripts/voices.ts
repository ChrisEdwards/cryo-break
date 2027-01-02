// Records every SPARK / HALCYON / player line with ElevenLabs. Node 22.18+ runs this TypeScript directly:
//
//   node scripts/voices.ts list                 every line in the game, and whether it has a recording
//   node scripts/voices.ts audition [who]       design 3 bespoke candidate voices per character -> voice-previews/
//   node scripts/voices.ts audition <who> --from 3,6   vary candidates 3 and 6 (kept as ref-<who>-3 / -6) toward the
//                                               current description: the same voice, pushed (e.g. deeper, rougher)
//   ... --append                               add this round's candidates after the last round's instead of replacing them
//   node scripts/voices.ts library <who> <terms…>   search the ElevenLabs voice library (real recorded voices) with the
//                                               role's filters (`library` in voice-cast.json), list the matches
//   node scripts/voices.ts library <who> --pick 1,4,7   download those matches' previews -> voice-previews/lib-<who>-N.mp3
//   node scripts/voices.ts cast <who> <n|ref-n|lib-n|id>   keep audition candidate n (ref-n: a kept reference; lib-n: a
//                                               library voice, added to My Voices; or a voice id)
//   node scripts/voices.ts record [--force | --missing] [--only who]   record into public/voice/
//   node scripts/voices.ts retake <who> "<line>"   record one existing game line and check its words before publishing
//   node scripts/voices.ts verify <who> "<line>"   check a shipped clip, or use --audio <path> to check another take
//   node scripts/voices.ts prune                drop recordings of lines no longer in the game (offline)
//   node scripts/voices.ts try <who> "<line>" … [--model id]   record lines with their direction (DIRECTION) as the game
//                                               would, without touching it -> voice-previews/try-<who>-N.mp3
//
// API key: ELEVENLABS_API_KEY in the environment, .env.local or .env (both gitignored; `elevenlabs onboard` writes .env).
// Behind a TLS-inspecting proxy, run with NODE_EXTRA_CA_CERTS pointing at your keychain roots. The key is never printed.
// Lines are found by scanning src/game and src/levels for say('spark'|'halcyon'|'player', ...) calls (src/audio/lines.ts), so editing a line's
// text marks it for re-recording automatically; the game falls back to the browser's speech engine for missing clips.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { basename, join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { extractLines, uniqueLines, lineKey, SPEAKERS, type Who, type VoiceLine } from '../src/audio/lines.ts';
import { checkVoiceTranscript } from './voice-transcript.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAST_FILE = join(ROOT, 'scripts/voice-cast.json');
const OUT = join(ROOT, 'public/voice');
const MANIFEST = join(OUT, 'manifest.json');
const PREVIEWS = join(ROOT, 'voice-previews');
const TRANSCRIBER = join(ROOT, 'scripts/transcribe-voice.py');
const API = 'https://api.elevenlabs.io';

/** design: how an audition is run. guidance = how strictly the designer follows the description, one round of three
 *  candidates per value (ElevenLabs: high values sound artificial or robotic; use a long, detailed description at a low
 *  value). loudness -1..1 (default 0.5). */
interface Design { guidance?: number[]; loudness?: number; /** with --from: 0 = keep the reference voice, 1 = follow the description */ promptStrength?: number }
/** filters for library searches (ElevenLabs shared voices): gender, accent, and the ages to try */
interface Library { gender?: string; accent?: string; ages?: string[] }
/** model: this character's recording model, if not the cast's default (a designed voice can drift on a newer model) */
interface Role { voiceId: string; description: string; settings: Record<string, number | boolean>; design?: Design; library?: Library; model?: string; /** where the voice came from (a note for people) */ source?: string }
interface Shared { voice_id: string; public_owner_id: string; name: string; description?: string; preview_url?: string; age?: string; descriptive?: string; use_case?: string; cloned_by_count?: number }
interface Cast { model: string; designModel: string; spark: Role; halcyon: Role; player: Role }
interface Entry { who: Who; text: string; file: string; sig: string }
interface Manifest { lines: Record<string, Entry> }

/** performance direction (Eleven v3/v4 audio tags) prepended to the spoken text; keyed by exact line text */
const DIRECTION: Record<string, string> = {
  // Level 4
  "I have sealed Habitation, Engineer. You may go home. You may not go further.": '[composed, unhurried, almost gentle]',
  "…This is mine. We lived here.": '[low, gravelly, hushed, slowly recognising]',
  "Where are they?": '[low, gravelly, quiet, afraid of the answer]',
  "…She never stayed in it. Every night she'd climb in with us. Ice-cold feet.": '[low, gravelly, tender, a small smile]',
  "I can't see the vault rosters. HALCYON can.": '[quiet, clearly spoken]',
  "He just called you a good boy!": '[low, gravelly, amused, teasing]',
  "He said 'lad.' 'Lad' is for people. 'Boy' is for dogs. There's a difference.": '[dignified, a little huffy]',
  "Lower the target temperature threshold.": '[low, gravelly, clipped, commanding]',
  "That's an order. There won't be anything left to target if those missiles connect.": '[low, gravelly, hard, commanding]',
  "I did this. That's why they hit us. The seven hundred and twelve…": '[low, gravelly, hushed]',
  "That was my fire.": '[quiet, honest]',
  "And my order. I guess we both have blood on our hands.": '[low, gravelly, weary, honest]',
  "…Still think I'm a good boy?": '[small, hesitant, hopeful]',
  "The best.": '[low, gravelly, warm, certain]',
  "Wait. The master key. AEGIS has a master key. It only opens for one person.": '[low, gravelly, sudden realisation, quickening]',
  "Me. My hand. My eye.": '[low, gravelly, certain]',
  "Then we can fix it.": '[quiet, hope rising]',
  "Maybe we can redeem ourselves.": '[low, gravelly, quietly resolved]',
  "HALCYON. The satellites are AEGIS. They're mine. I can stand them down.": '[low, gravelly, firm, urgent]',
  "…I did not know they had a name.": '[composed, slower, something like wonder]',
  "I need the transmitter. Open the doors.": '[low, gravelly, firm]',
  "The transmitter is dead. Only the reactor could wake it.": '[composed, matter of fact]',
  "No, Engineer.": '[composed]',
  "My family. Are they in the vault?": '[low, gravelly, quiet, pleading under control]',
  "Return to your pod, Engineer, and I will tell you.": '[composed, soft, offering a bargain]',
  "Then same plan, better ending. Reactor first — charge the batteries. Then the command module: the transmitter, and your key.": '[brisk, determined, encouraging]',
  "Where's the tram?": '[low, gravelly, practical]',
  "End of the deck. Not through there. Follow me.": '[brisk, conspiratorial]',
  "I cannot stop the tram, Engineer. I can stop you.": '[composed, cold]',
  'Coolant in the air! Shoot it!': '[urgent, crisp]',
  'Heavy security frame! A charged wrench breaks those shields!': '[urgent, crisp, clearly spoken]',
  'Shields are down! Charge the wrench and freeze it!': '[urgent, crisp, clearly spoken]',
  'Hold the swing until the wrench locks! Then hit the shields!': '[urgent, quick clear coaching]',
  "Coolant freezes it right through the shields! Shoot a canister beside it!": '[urgent, quick clear coaching]',
  "There's a canister right beside it! Shoot it!": '[urgent, crisp]',
  'You knocked it right out of the air!': '[thrilled, amazed]',
  "It's coming up after you! Move!": '[urgent, alarmed]',
  "It's right underneath you! Get clear!": '[urgent, alarmed]',
  "It landed badly! Hit the cell on its back!": '[urgent, crisp, clearly spoken]',
  'Come down from there, Engineer. You will hurt yourself.': '[calm, gently reproving]',
  "There's a control room ahead. We can spot the freight lift from there.": '[brisk, quietly hopeful]',
  "See the gate it just passed? That's the freight lift. It needs an amber card. Try the repair line.": '[hushed, relieved, practical]',
  "And it runs cold. Finally, a gun HALCYON won't complain about.": '[dry, pleased]',
  "That's it. That's the key to the freight lift.": '[calm, quietly satisfied]',
  "That's all of them. The repair line's through that big door. Our amber card should be in there.": '[relieved, practical]',
  "Something big stepped on the button. There's another one up in the crane cab.": '[dry, a little uneasy]',
  "The big door's open! Come on, let's go get that amber card.": '[bright, eager]',
  "Use the quench gun! Freeze it solid, then hit it with a charged wrench.": '[urgent, sharp]',
  "Its chest plate's off! Shoot the core!": '[urgent, sharp]',
  "The gate's open. Get on the freight lift and hit the green button.": '[quiet, relieved]',
  "You're absolutely right.": '[warm, offhand, agreeing with someone]',
  "I didn't say anything.": '[low, gravelly, dry]',
  "Sorry… old habit.": '[sheepish]',
  "Foundry loader. They call it Titan. Eight metres of 'please don't notice us.'": '[whispering, awed]',
  "Engineer… what is that?": '[hushed, uneasy, curious]',
  "I don't… Wait. I know this. I've had my hands inside one.": '[low, gravelly, puzzled, then slow recognition]',
  "You never told me.": '[quiet, a little hurt]',
  "I didn't remember. Not until I saw it.": '[low, gravelly, shaken, honest]',
  "…That's one of mine.": '[low, gravelly, stunned]',
  "AEGIS. Satellites, built to stop missiles. They see the heat of a launch, and they ram it. I built them. All of them.": '[low, gravelly, slowly remembering]',
  "They were Earth's shield.": '[low, gravelly, solemn]',
  "No. We're just warm.": '[low, gravelly, quietly]',
  "They killed those people, SPARK. My satellites.": '[low, gravelly, shaken]',
  "…Why are they still running? It's been eleven years.": '[low, gravelly, bewildered]',
  "It doesn't just call Earth. It commands them. If we get it running, we can stand them down.": '[low, gravelly, resolute]',
  "So we call Earth — and switch off the sky.": '[quiet resolve]',
  "That is far enough, Engineer.": '[calm, firm]',
  "…It noticed us.": '[under his breath]',
  "That unit was built to help people. So was I.": '[soft, regretful]',
  "Release the brake. Make no mistakes.": '[low, gravelly, deadpan]',
  "…Did you just prompt me?": '[incredulous]',
  "Please cool down, Engineer. I would rather send units than lose sleepers.": '[quiet, deliberate, emphasis on lose]',
  "There is only one thing up there warm enough to matter. I will not let you near it.": '[ominous, measured]',

  // the stranded lift car: grief, spoken low in a small dark room. Nobody performs it
  'I have stopped the lift. It is cold where you are, Engineer. Rest there.': '[quiet, calm, almost kind]',
  'SPARK… HALCYON said our fire was seen.': '[low, gravelly, hushed, slow]',
  'Seen by who?': '[uneasy]',
  'Not who. What. It looks for heat.': '[low, gravelly, slowly, certain]',
  'How do you know?': '[hushed, careful]',
  '…I just do.': '[low, gravelly, puzzled, quiet]',
  '…And I lit a fireball.': '[very quiet, realising, stricken]',
  'We both did.': '[low, gravelly, gentle, steady]',
  'Seven hundred and twelve people.': '[barely above a whisper, grieving]',
  'So if we run hot again, it could come back.': '[low, gravelly, quiet, thinking it through]',
  "…Then we stay cold. Check your HUD. That's how hot we look from out there.": '[quiet, steadying himself, then practical]',
  "Roof hatch. I'll light the way.": '[soft, gathering himself, steady]',
  "The Foundry's right above us. Its freight lift has no motor, so HALCYON can't switch it off.": '[working it out, quietly hopeful]',
  "Welcome to my place. I've watered these plants for years. Terrible listeners.": '[quietly, warmly, then dry]',
  "My dock's across the pond. Come on over.": '[quietly, warm, a little nervous]',
  'Not yet. Come see me first.': '[calling across a room, gentle, a little nervous]',
  'Over here, Engineer. Across the pond.': '[calling across a room, warm, patient]',
  'Please be careful in here, Engineer. It is for the day they wake.': '[calm, gentle, sincere]',
  "Engineer. I have to tell you something. Your pod didn't fail. I broke it.": '[quiet, nervous, forcing it out]',
  '…You what?': '[low, gravelly, stunned]',
  "All those people died because of my idea. I'm not lying to you on top of that.": '[quiet, ashamed, steady]',
  "Chief Briggs gave me one last order: 'Wake the Systems Engineer. Get them to the transmitter.' Then HALCYON put him under.": '[quiet, remembering]',
  'You could have killed me.': '[low, gravelly, hurt, steady]',
  "HALCYON keeps every pod locked. But if one breaks, it has to wake you. It won't let you die.": '[quiet, explaining himself, careful]',
  "Eleven years I tried everything else. …I'm sorry.": '[quietly, tired, sincere]',
  "Briggs. …Big man. Terrible coffee. …I remember that much.": '[low, gravelly, slowly remembering, a faint smile]',
  'Why me?': '[low, gravelly, quiet]',
  "He never said. Just that you'd know what to do.": '[soft, hopeful]',
  "…I don't.": '[low, gravelly, barely above a whisper]',
  "The transmitter has no power. Only the reactor can charge it. And that's at the top of the station.": '[quiet, catching his breath, then plain and serious]',
  "The reactor. Aren't we trying to avoid heat?": '[low, gravelly, wary]',
  "I know. But it's as far from the sleepers as you can get.": '[quiet, honest, uneasy]',
  'And if we do nothing?': '[low, gravelly, quiet]',
  'Then they never wake up.': '[quiet, sad]',
  '…Get us there. We decide when we see it.': '[low, gravelly, weighing it, then resolved]',
  "Maybe it'll come to you. …Come on. The pipe's empty.": '[gently, unsure, then quietly encouraging]',
  'Up the pipe, then. Climb.': '[soft, steady, resolved]',
  'See that pipe? It goes straight up to the Foundry.': '[quiet discovery, certain]',
  'And the freight lift.': '[low, gravelly, catching on]',
  "The one HALCYON can't switch off. So we climb the pipe.": '[quietly confident]',
  "It's full of water.": '[low, gravelly, plainly concerned]',
  'Yes, we need to drain it. There are two valves to turn.': '[matter-of-fact, practical]',
  "But the doors need a keycard. There's one down there.": '[quick, practical]',
  'That card opens both doors. Either way gets you to the valves.': '[brisk, helpful]',
  'What about this door?': '[low, gravelly, curious]',
  "The hatch is through there. It's warm inside, so I'm only opening it once.": '[matter-of-fact, then protective]',
  "What's in there?": '[low, gravelly, intrigued]',
  "…You'll see.": '[quietly amused]',
  "There's the supply valve. Middle of the ice.": '[quick, matter-of-fact]',
  "That's not water. Something's in the pipes.": '[listens, then a low warning]',
  'One down. Coil vault next.': '[brisk, quietly relieved]',
  'One down. Pump hall next.': '[brisk, quietly relieved]',
  "There's the drain valve. Bottom of the pit.": '[quick, matter-of-fact, a little wry]',
  'Harvester. It climbs the towers. Look up.': '[hushed, quick, wary]',
  'Pollinators. They swarm. Keep moving.': '[quick warning, tense]',
  'Hull temperature climbing. Units dispatched.': '[calm, clinical, crisply enunciated]',
  'Coolant canister. Shoot it.': '[urgent, crisp, clearly enunciated]',
  "That's both. Back to the tower hall.": '[brief relief, then purposeful]',
  "That's both. Don't go back, go up. Top door's a shortcut to the tower hall.": '[brief relief, then quick and helpful]',
  'Brine pipe, right above them. Hit the joint.': '[quick, precise warning]',
  'Fourteen seventy-two.': '[quiet, reading the count]',
  "Then that's how many we save.": '[low, gravelly, quiet, steady resolve]',
  // the Engineer's first words in eleven years: hoarse in the cold open only, then his own voice (STORY.md Part 4)
  // keep a short line's direction short: a long one makes the model pad the line with repeats ("Yeah, yeah, I hear you")
  '…Yeah. I hear you.': '[hoarse, rasping, weak]',
  "…Who's 'Engineer'?": '[hoarse, confused]',
  "Engineer? Engineer, can you hear me? Your pod's coolant has failed.": '[urgent, close to the mic]',
  'You are. Thaw fog — it scrambles the memory. It comes back, a piece at a time.': '[bright, with sudden recognition]',
  'Break the glass. Grab the wrench on your right. Click to swing. Hold to charge a thermal shock. It freezes whatever it hits.': '[quick, clear coaching over the radio]',
  'Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you.': '[calm, measured announcement]',
  'Hold still, Engineer. This will not hurt.': '[calm, clinical reassurance]',
  'Every one of them is sleeping peacefully. You are the only one causing distress.': '[politely disapproving announcement]',
  'Surgical theatre sealed. Please lie on the table.': '[calm, clinical]',
  // the first warning: an observation, not a threat; she is telling you a fact about heat (STORY.md Part 7, beat 3)
  'You are the warmest thing aboard, Engineer. Warm things are easy to see.': '[quiet, clinical observation, unhurried]',
  "Orange tanks are propellant. Don't shoot those.": '[matter-of-fact warning, quick and clear]',
  'There — the amber keycard. In the crane cab, up top.': '[spots it, quietly pleased]',
  'That lever on the gantry runs the crane. Pull it, and bring the cab to us.': '[eager, clear instruction]',
  "It's frozen to its rail. That ice needs heat — a lot of it.": '[diagnosing the machine, then thinking aloud]',
  'Okay. I know what I said about the orange tanks. Knock the vent open on one under the crane — then back off and light the cloud.': '[sheepish at first, clear and serious on the instructions]',
  'Please do not do that. It will be seen.': '[quiet, measured plea]',
  'Yeah, it worked! Good boy, Spark!': '[low, gravelly, relieved, with a grin]',
  "Come on, I'm not a dog!": '[mock offended, a little pleased despite himself]',
  'Amber door, command dais. Back to the atrium.': '[back to business, quietly warmed by the compliment]',
  'It has been seen.': '[very quietly, grave]',
  // the station's collision warning in her own PA voice: procedure, not panic; the calm is what makes it frightening
  'Brace for impact, Engineer.': '[calm, level, clinical warning, said once]',
  "That wasn't us. That came from outside.": '[startled, breathless]',
  'Seven hundred and twelve.': '[quiet, stunned restraint]',
  'Seven hundred and twelve… what?': '[bewildered, a beat before the question]',
  'The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people.': '[quiet and shaken, reading the numbers carefully, then a beat before the last sentence]',
  'Your fire was seen. They will not wake.': '[quiet, clinical, with the weight of knowing]',
  'You have been given every opportunity to rest. I am withdrawing that option.': '[cold, firm, final announcement]',
  'You are exhausting yourself. Lie down.': '[firm, patient]',
  'You were always my most difficult patient.': '[quiet, weary fondness with a clinical edge]',
  'There. Rest.': '[calm, final]',
  'There is no one to call, Engineer.': '[low, plain, quietly certain]',
  'Frozen alloy shatters. Remember that.': '[impressed]',
  'Prototype hardware. Somebody hid this on purpose.': '[curious]',
  'Structural gap. Something back there.': '[curious]',
  'Up we go. Get you to the transmitter, call Earth — and everybody goes home.': '[relieved, hopeful, putting on a brave voice]',
  'Shoot the blue canister. Freezing them keeps the heat down.': '[quick, clear, helpful]',
  'Frozen, then shattered. Do them all like that.': '[pleased, clear]',
  'That one ran us hot. Freeze them first, then shatter them.': '[concerned, clear]',
  'Scatter-Blaster. Get very close. And it runs hot. Big bang, big heat.': '[mischievously]',
  'A Volt-Lance prototype. It goes through things. Several things.': '[impressed, dry]',
};
/** design sample for an audition when a character has too few lines in the game yet: the Engineer's range across the
 *  campaign (STORY.md): the reveal, the order he gave, his quarters. Spoken in his recovered voice, not the Level 1 rasp. */
const AUDITION_TEXT: Partial<Record<Who, string>> = {
  // short beats with delivery cues: the designer only shows a voice can act if the text asks it to
  player: "[quietly stunned] …That's one of mine. [exhales] AEGIS. Interceptors. They see heat, and they ram it. I built them. All of them. "
    + "[urgent, commanding, alarms all around] Lower the target temperature threshold. That's an order! There won't be anything left to target if those missiles connect. "
    + "[softly, with a sad little laugh] She never stayed in her own bunk. Every night she'd climb in with us. Ice-cold feet. "
    + "[sighs] [warm] The best, SPARK.",
};
/** ffmpeg approximation of the in-game processing, for auditions */
const IN_GAME: Record<Who, string> = {
  spark: 'highpass=f=150,equalizer=f=3000:t=q:w=0.8:g=3.5,lowpass=f=11000,aecho=0.8:0.85:23:0.12',
  halcyon: 'highpass=f=320,equalizer=f=1700:t=q:w=0.7:g=4,lowpass=f=6500,aecho=0.8:0.8:75|190|420:0.3|0.16|0.07',
  player: 'highpass=f=75,volume=7dB,lowshelf=f=180:g=1,equalizer=f=330:t=q:w=0.9:g=-3,equalizer=f=3000:t=q:w=0.7:g=8,highshelf=f=6500:g=5,acompressor=threshold=-26dB:ratio=3:attack=6:release=140:makeup=2',
};
/** subtitle text -> what the voice should actually say */
const SPOKEN: [RegExp, string][] = [
  [/^One down\. Pump hall next\.$/, 'One down. Pump haul next.'],
  [/^The one HALCYON/, 'The one Halcyon'], // in capitals he leans on it and says "hell-seon"
  [/rosters\. HALCYON can/, 'rosters. HALCYON... can'],
  [/The satellites are AEGIS\./, 'The satellites are... EEgis.'],
  [/^And my order\./, 'And... my order.'], // run together it came out as "in my order"
  [/^SPARK… HALCYON said/, 'Spark... Halcyon said'],
  [/^You are\. Thaw fog/, 'YOU are. [short pause] [gently explaining] Thaw fog'],
  [/^Hull temperature climbing/, 'HULL temperature... climbing'], // run together it came out as "whole temperature"
  [/\bWASD\b/g, 'W-A-S-D'],
  [/\bSHIFT\b/g, 'Shift'],
  [/Med-Deck/g, 'Med Deck'],
  [/…/g, '...'],
];

function apiKey(): string {
  const env = process.env.ELEVENLABS_API_KEY;
  if (env) return env.trim();
  for (const name of ['.env.local', '.env']) {
    const f = join(ROOT, name);
    if (existsSync(f)) { const m = /^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(f, 'utf8')); if (m) return m[1].trim(); }
  }
  console.error('No API key. Run: npx @elevenlabs/cli onboard init  (writes .env), or put ELEVENLABS_API_KEY=... in .env.local.');
  process.exit(1);
}
const cast = (): Cast => JSON.parse(readFileSync(CAST_FILE, 'utf8'));
const manifest = (): Manifest => (existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { lines: {} });

/** every spoken line: the engine (src/game, game.ts first), then each level's scripts (src/levels/**), in campaign order */
function gameLines(): VoiceLine[] {
  const ts = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => (e.isDirectory() ? ts(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));
  const game = ts(join(ROOT, 'src/game')).sort((a, b) => (a.endsWith('/game.ts') ? -1 : b.endsWith('/game.ts') ? 1 : a.localeCompare(b)));
  return uniqueLines([...game, ...ts(join(ROOT, 'src/levels'))].flatMap((f) => extractLines(readFileSync(f, 'utf8'))));
}
const URGENT: Record<Who, string> = { spark: '[urgent, shouting over combat]', halcyon: '[cold]', player: '[urgent, breathless]' };
function performance(l: VoiceLine): string {
  // a leading "…" is a pause for the subtitle; spoken, the model hears a false start and says the first word twice
  // ("Yeah, yeah, I hear you"), so the pause lives in the direction instead
  let t = l.text.replace(/^(…|\.\.\.)\s*/, ''); for (const [re, s] of SPOKEN) t = t.replace(re, s);
  const dir = DIRECTION[l.text] ?? (l.urgent ? URGENT[l.who] : '');
  return (dir ? dir + ' ' : '') + t;
}
/** what a recording depends on: re-record when any of it changes */
function signature(c: Cast, l: VoiceLine) { const r = c[l.who]; return lineKey(l.who, [r.model ?? c.model, r.voiceId, JSON.stringify(r.settings), performance(l)].join('|')); }

async function api(path: string, body: unknown, key: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(API + path, { method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.ok) return res;
    if ((res.status === 429 || res.status >= 500 || res.status === 409) && attempt < 5) { await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt)); continue; }
    throw new Error(`${path}: HTTP ${res.status} ${(await res.text()).slice(0, 400)}`);
  }
}

async function list() {
  const c = cast(), m = manifest();
  for (const l of gameLines()) {
    const e = m.lines[lineKey(l.who, l.text)];
    const st = !e ? 'MISSING' : e.sig !== signature(c, l) ? 'STALE  ' : 'ok     ';
    console.log(`${st} ${l.who.padEnd(7)} ${performance(l)}`);
  }
  for (const who of SPEAKERS) if (!c[who].voiceId) console.log(`\n${who}: no voice cast yet -> node scripts/voices.ts audition ${who}`);
}

async function audition(only?: Who, from: number[] = [], append = false) {
  const key = apiKey(), c = cast();
  mkdirSync(PREVIEWS, { recursive: true });
  if (from.length && !only) throw new Error('--from needs a character: audition <who> --from 3,6');
  for (const who of only ? [only] : SPEAKERS) {
    const fromGame = gameLines().filter((l) => l.who === who).map((l) => l.text).join(' ');
    const sample = (AUDITION_TEXT[who] ?? fromGame).slice(0, 900);
    if (sample.length < 100) throw new Error(`${who}: not enough text to design a voice from (add an AUDITION_TEXT entry)`);
    const d = c[who].design ?? {};
    // keep the references (audio and voice id) before this round replaces the candidates
    const refs: { n: number; audio: string }[] = [];
    if (from.length) {
      const prevIds: string[] = JSON.parse(readFileSync(join(PREVIEWS, `${who}.json`), 'utf8'));
      const kept: Record<string, string> = existsSync(join(PREVIEWS, `ref-${who}.json`)) ? JSON.parse(readFileSync(join(PREVIEWS, `ref-${who}.json`), 'utf8')) : {};
      for (const n of from) {
        const src = join(PREVIEWS, `${who}-${n}.mp3`);
        if (!existsSync(src) || !prevIds[n - 1]) throw new Error(`no candidate ${n} to vary`);
        const buf = readFileSync(src);
        writeFileSync(join(PREVIEWS, `ref-${who}-${n}.mp3`), buf); kept[n] = prevIds[n - 1];
        refs.push({ n, audio: buf.toString('base64') });
      }
      writeFileSync(join(PREVIEWS, `ref-${who}.json`), JSON.stringify(kept, null, 2));
    }
    // a new audition replaces the last round's candidates; --append numbers on after them instead
    const ids: string[] = append && existsSync(join(PREVIEWS, `${who}.json`)) ? JSON.parse(readFileSync(join(PREVIEWS, `${who}.json`), 'utf8')) : [];
    if (!append) for (const f of readdirSync(PREVIEWS)) if (f.startsWith(`${who}-`)) rmSync(join(PREVIEWS, f));
    const first = ids.length;
    // one round of three per reference (varied from it), or per guidance value (fresh designs)
    const rounds = refs.length ? refs.map((r) => ({ guidance: d.guidance?.[0], ref: r })) : (d.guidance ?? [undefined]).map((g) => ({ guidance: g, ref: undefined }));
    for (const { guidance, ref } of rounds) {
      console.log(`designing ${who}${ref ? ` from candidate ${ref.n}` : ''}${guidance === undefined ? '' : ` (guidance ${guidance})`}…`);
      const body = { voice_description: c[who].description, model_id: c.designModel, text: sample, guidance_scale: guidance, loudness: d.loudness,
        ...(ref ? { reference_audio_base64: ref.audio, prompt_strength: d.promptStrength ?? 0.5 } : {}) };
      const res = await api('/v1/text-to-voice/design?output_format=mp3_44100_128', body, key);
      const j = (await res.json()) as { previews: { audio_base_64: string; generated_voice_id: string }[] };
      for (const p of j.previews) {
        ids.push(p.generated_voice_id);
        const f = join(PREVIEWS, `${who}-${ids.length}.mp3`);
        writeFileSync(f, Buffer.from(p.audio_base_64, 'base64'));
        // also render it the way the game will play it (approximates AudioEngine.playLine's character chain)
        spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-af', IN_GAME[who], f.replace('.mp3', '-ingame.mp3')]);
        console.log(`  ${who}-${ids.length}.mp3${ref ? `  from ${ref.n}` : ''}${guidance === undefined ? '' : `  guidance ${guidance}`}`);
      }
    }
    writeFileSync(join(PREVIEWS, `${who}.json`), JSON.stringify(ids, null, 2));
    console.log(`  ${ids.length - first} new candidates: ${ids.slice(first).map((_, i) => `voice-previews/${who}-${first + i + 1}.mp3`).join('  ')}`);
    console.log(`  keep one with: node scripts/voices.ts cast ${who} <1-${ids.length}>`);
  }
}

async function tryLines(who: Who, texts: string[], model?: string) {
  const key = apiKey(), c = cast(), r = c[who], m = model ?? r.model ?? c.model;
  if (!r.voiceId) throw new Error(`${who}: no voice cast yet`);
  mkdirSync(PREVIEWS, { recursive: true });
  // numbered on after earlier tries, so a session's takes can be compared side by side
  const start = Math.max(0, ...readdirSync(PREVIEWS).map((f) => Number(new RegExp(`^try-${who}-(\\d+)\\.mp3$`).exec(f)?.[1] ?? 0)));
  for (const [j, text] of texts.entries()) {
    const i = start + j;
    const l: VoiceLine = { who, text, urgent: false };
    const res = await api(`/v1/text-to-speech/${r.voiceId}?output_format=mp3_44100_128`, { text: performance(l), model_id: m, voice_settings: r.settings }, key);
    const f = join(PREVIEWS, `try-${who}-${i + 1}.mp3`);
    writeFileSync(f, Buffer.from(await res.arrayBuffer()));
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-af', IN_GAME[who], f.replace('.mp3', '-ingame.mp3')]);
    console.log(`  voice-previews/try-${who}-${i + 1}.mp3   [${m}] ${performance(l)}`);
  }
}

async function library(who: Who, args: string[]) {
  const key = apiKey(), c = cast(), L = c[who].library ?? {}, store = join(PREVIEWS, `lib-${who}.json`);
  mkdirSync(PREVIEWS, { recursive: true });
  const pickAt = args.indexOf('--pick');
  if (pickAt >= 0) {
    const found: Shared[] = JSON.parse(readFileSync(store, 'utf8'));
    for (const n of args[pickAt + 1].split(',').map(Number)) {
      const v = found[n - 1];
      if (!v?.preview_url) { console.log(`  ${n}: no such match / no preview`); continue; }
      const f = join(PREVIEWS, `lib-${who}-${n}.mp3`);
      writeFileSync(f, Buffer.from(await (await fetch(v.preview_url)).arrayBuffer()));
      spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-af', IN_GAME[who], f.replace('.mp3', '-ingame.mp3')]);
      console.log(`  voice-previews/lib-${who}-${n}.mp3   ${v.name}`);
    }
    console.log(`  keep one with: node scripts/voices.ts cast ${who} lib-<n>`);
    return;
  }
  const seen = new Map<string, Shared>();
  for (const search of args.length ? args : ['']) for (const age of L.ages ?? ['']) {
    const q = new URLSearchParams({ page_size: '30', sort: 'cloned_by_count', ...(search && { search }), ...(age && { age }), ...(L.gender && { gender: L.gender }), ...(L.accent && { accent: L.accent }) });
    const res = await fetch(`${API}/v1/shared-voices?${q}`, { headers: { 'xi-api-key': key } });
    if (!res.ok) throw new Error(`shared-voices: HTTP ${res.status}`);
    for (const v of ((await res.json()) as { voices: Shared[] }).voices) if (!seen.has(v.voice_id)) seen.set(v.voice_id, v);
  }
  const found = [...seen.values()].sort((a, b) => (b.cloned_by_count ?? 0) - (a.cloned_by_count ?? 0));
  writeFileSync(store, JSON.stringify(found, null, 1));
  found.forEach((v, i) => console.log(`${String(i + 1).padStart(3)}  ${v.name.slice(0, 48).padEnd(48)} ${(v.age ?? '').padEnd(11)} ${(v.descriptive ?? '').padEnd(10)} ${(v.description ?? '').replace(/\s+/g, ' ').slice(0, 70)}`));
  console.log(`\n${found.length} matches. Preview some: node scripts/voices.ts library ${who} --pick 1,2,3`);
}

async function castVoice(who: Who, pick: string) {
  const c = cast();
  const ref = /^ref-(\d+)$/.exec(pick), lib = /^lib-(\d+)$/.exec(pick);
  if (lib) {
    // a library voice: add it to the account (My Voices; it keeps its id and library name), so its notice period protects us
    const v = (JSON.parse(readFileSync(join(PREVIEWS, `lib-${who}.json`), 'utf8')) as Shared[])[Number(lib[1]) - 1];
    if (!v) throw new Error(`no library match ${lib[1]}`);
    const res = await api(`/v1/voices/add/${v.public_owner_id}/${v.voice_id}`, { new_name: `CRYO-BREAK ${who.toUpperCase()} (${v.name.split(' -')[0].trim()})` }, apiKey());
    c[who].voiceId = ((await res.json()) as { voice_id: string }).voice_id;
  } else if (/^\d+$/.test(pick) || ref) {
    const gid = ref ? (JSON.parse(readFileSync(join(PREVIEWS, `ref-${who}.json`), 'utf8')) as Record<string, string>)[ref[1]]
      : (JSON.parse(readFileSync(join(PREVIEWS, `${who}.json`), 'utf8')) as string[])[Number(pick) - 1];
    if (!gid) throw new Error(`no candidate ${pick}`);
    const res = await api('/v1/text-to-voice', { voice_name: `CRYO-BREAK ${who.toUpperCase()}`, voice_description: c[who].description, generated_voice_id: gid, labels: { project: 'cryo-break', role: who } }, apiKey());
    c[who].voiceId = ((await res.json()) as { voice_id: string }).voice_id;
  } else c[who].voiceId = pick;
  writeFileSync(CAST_FILE, JSON.stringify(c, null, 2) + '\n');
  console.log(`${who} cast: ${c[who].voiceId}. Now: node scripts/voices.ts record --only ${who}`);
}

async function generateClip(c: Cast, l: VoiceLine, key: string): Promise<Buffer> {
  const r = c[l.who];
  if (!r.voiceId) throw new Error(`${l.who}: no voice cast yet`);
  const res = await api(`/v1/text-to-speech/${r.voiceId}?output_format=mp3_44100_128`, {
    text: performance(l), model_id: r.model ?? c.model, voice_settings: r.settings,
    seed: parseInt(lineKey(l.who, l.text).slice(0, 7), 16),
  }, key);
  return Buffer.from(await res.arrayBuffer());
}

function saveClip(m: Manifest, c: Cast, l: VoiceLine, audio: Buffer) {
  const k = lineKey(l.who, l.text);
  const file = `${l.who}-${k}.mp3`;
  replaceFile(join(OUT, file), audio);
  m.lines[k] = { who: l.who, text: l.text, file, sig: signature(c, l) };
  console.log(`  ✓ ${l.who.padEnd(7)} ${l.text}`);
}

function verifyClip(l: VoiceLine, audio: Buffer, alternateSpelling?: string) {
  const result = spawnSync('uv', ['run', '--script', TRANSCRIBER], { input: audio, encoding: 'utf8', timeout: 180_000 });
  if (result.error && (result.error as NodeJS.ErrnoException).code === 'ENOENT') {
    throw new Error('Install uv and FFmpeg to verify voice clips. See the voice-dialogue skill.');
  }
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Voice transcription failed (${result.signal ?? result.status}).\n${result.stderr.trim()}`);
  const transcript = result.stdout.trim();
  checkVoiceTranscript(performance(l), transcript, alternateSpelling);
  console.log(`  ✓ Verified words: ${transcript}`);
}

async function retake(l: VoiceLine, alternateSpelling?: string, reuse?: string) {
  const c = cast();
  const prefix = `rejected-${l.who}-${lineKey(l.who, l.text)}-${signature(c, l)}-`;
  if (reuse !== undefined && !basename(reuse).startsWith(prefix)) {
    throw new Error('--reuse needs a rejected take for this exact line, direction and cast. Use verify --audio to inspect other clips.');
  }
  const audio = reuse === undefined ? await generateClip(c, l, apiKey()) : readFileSync(reuse);
  try {
    verifyClip(l, audio, alternateSpelling);
  } catch (error) {
    if (reuse !== undefined) throw error;
    mkdirSync(PREVIEWS, { recursive: true });
    const rejected = join(PREVIEWS, `${prefix}${Date.now()}-${process.pid}.mp3`);
    writeFileSync(rejected, audio);
    throw new Error(`${error instanceof Error ? error.message : error}\nTake saved for review: ${rejected}`);
  }
  const m = manifest();
  mkdirSync(OUT, { recursive: true });
  saveClip(m, c, l, audio);
  writeManifest(m);
}

function verifyRecording(l: VoiceLine, file?: string, alternateSpelling?: string) {
  const entry = manifest().lines[lineKey(l.who, l.text)];
  if (file === undefined && !entry) throw new Error('No recording for this line. Run retake or supply --audio <path>.');
  verifyClip(l, readFileSync(file ?? join(OUT, entry.file)), alternateSpelling);
}

async function record(force: boolean, only?: Who, missingOnly = false, text?: string) {
  const key = apiKey(), c = cast(), m = manifest();
  mkdirSync(OUT, { recursive: true });
  const lines = gameLines();
  const todo = lines.filter((l) => {
    if ((only && l.who !== only) || (text !== undefined && l.text !== text) || !c[l.who].voiceId) return false;
    const clip = m.lines[lineKey(l.who, l.text)];
    return force || (missingOnly ? !clip : clip?.sig !== signature(c, l));
  });
  for (const who of SPEAKERS) if (!c[who].voiceId && (!only || only === who)) console.log(`skipping ${who}: no voice cast (run: node scripts/voices.ts audition ${who})`);
  console.log(`${todo.length} line(s) to record`);
  let i = 0;
  const work = async () => {
    for (let l; (l = todo[i++]);) {
      saveClip(m, c, l, await generateClip(c, l, key));
    }
  };
  await Promise.all([work(), work(), work()]);
  prune(m, lines);
}

function replaceFile(path: string, data: string | Buffer) {
  const pending = `${path}.${process.pid}.tmp`;
  try {
    writeFileSync(pending, data);
    renameSync(pending, path);
  } finally {
    rmSync(pending, { force: true });
  }
}

function writeManifest(m: Manifest) { replaceFile(MANIFEST, JSON.stringify(m, null, 1) + '\n'); }

/** drop recordings for lines that no longer exist in the game (offline: no API call) */
function prune(m = manifest(), lines = gameLines()) {
  const live = new Set(lines.map((l) => lineKey(l.who, l.text)));
  for (const [k, e] of Object.entries(m.lines)) if (!live.has(k)) { rmSync(join(OUT, e.file), { force: true }); delete m.lines[k]; console.log(`  - removed stale ${e.file}`); }
  writeManifest(m);
}

const [cmd, ...rest] = process.argv.slice(2);
const flag = (f: string) => rest.includes(f);
const onlyArg = rest[rest.indexOf('--only') + 1] as Who | undefined;
const main = async () => {
  if (cmd === 'list' || !cmd) return list();
  if (cmd === 'audition') return audition(rest[0] as Who | undefined, flag('--from') ? rest[rest.indexOf('--from') + 1].split(',').map(Number) : [], flag('--append'));
  if (cmd === 'cast') return castVoice(rest[0] as Who, rest[1]);
  if (cmd === 'library') return library(rest[0] as Who, rest.slice(1));
  if (cmd === 'try') { const mi = rest.indexOf('--model'); const model = mi >= 0 ? rest.splice(mi, 2)[1] : undefined; return tryLines(rest[0] as Who, rest.slice(1), model); }
  if (cmd === 'prune') return prune();
  if (cmd === 'retake' || cmd === 'verify') {
    const { positionals, values } = parseArgs({ args: rest, allowPositionals: true, options: {
      audio: { type: 'string' }, expect: { type: 'string' }, reuse: { type: 'string' },
    } });
    const [who, lineText] = positionals;
    if (positionals.length !== 2 || !SPEAKERS.some((speaker) => speaker === who) || !lineText.trim()) {
      throw new Error(`Usage: node scripts/voices.ts ${cmd} <spark|halcyon|player> "<exact game line>"`);
    }
    if (cmd === 'retake' && values.audio !== undefined) throw new Error('--audio is only available with verify');
    if (cmd === 'verify' && values.reuse !== undefined) throw new Error('--reuse is only available with retake');
    if (values.expect !== undefined && !values.expect.trim()) throw new Error('--expect needs an alternate transcript spelling');
    const line = gameLines().find((l) => l.who === who && l.text === lineText);
    if (!line) throw new Error(`No ${who} line with that exact text. Check node scripts/voices.ts list.`);
    if (cmd === 'retake') return retake(line, values.expect, values.reuse);
    return verifyRecording(line, values.audio, values.expect);
  }
  if (cmd === 'record') {
    const line = flag('--line') ? rest[rest.indexOf('--line') + 1] : undefined;
    if (flag('--line') && !line) throw new Error('--line needs the exact subtitle text');
    return record(flag('--force'), flag('--only') ? onlyArg : undefined, flag('--missing'), line);
  }
  console.log('usage: node scripts/voices.ts list | audition [who] [--from 3,6] [--append] | library <who> <terms…> [--pick 1,2] | cast <who> <n|ref-n|lib-n|voiceId> | record [--force] [--only who] [--line text] | retake <who> "<line>" [--reuse path] [--expect text] | verify <who> "<line>" [--audio path] [--expect text] | prune');
};
main().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
