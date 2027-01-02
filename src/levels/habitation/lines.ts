import type { GuideLine } from '../../game/guided';

// The locked script is in docs/STORY.md, Level 4. Briggs and the officer have no voices yet: they are read.
export const lines = {
  arrival: [
    { who: 'halcyon', text: "I have sealed Habitation, Engineer. You may go home. You may not go further." },
  ],
  home: [
    { who: 'player', text: "…This is mine. We lived here." },
    { who: 'player', text: "Where are they?", pause: 1.2 },
  ],
  bunk: [
    { who: 'player', text: "…She never stayed in it. Every night she'd climb in with us. Ice-cold feet." },
    { who: 'spark', text: "I can't see the vault rosters. HALCYON can.", pause: 1.4 },
  ],
  briggs: [
    { who: 'briggs', text: "Engineer. If you're hearing this, SPARK got you out. Good lad." },
    { who: 'player', text: "He just called you a good boy!" },
    { who: 'spark', text: "He said 'lad.' 'Lad' is for people. 'Boy' is for dogs. There's a difference." },
    { who: 'briggs', text: "Remember when you lowered the threshold? …Well. It worked. It worked a little too well." },
  ],
  memory: [
    { who: 'officer', text: "The satellites aren't picking up the missiles, sir. They've found a way to launch them cold. We're defenceless." },
    { who: 'player', text: "Lower the target temperature threshold." },
    { who: 'officer', text: "But sir — that could target non-military—" },
    { who: 'player', text: "That's an order. There won't be anything left to target if those missiles connect." },
  ],
  after: [
    { who: 'briggs', text: "It's still set that low. It fires on anything warm. Us included. Only you can stand it down.", pause: 1.2 },
    { who: 'briggs', text: "I'd offer you a coffee. You always hated mine." },
  ],
  bond: [
    { who: 'player', text: "I did this. That's why they hit us. The seven hundred and twelve…" },
    { who: 'spark', text: "That was my fire." },
    { who: 'player', text: "And my order. I guess we both have blood on our hands." },
    { who: 'spark', text: "…Still think I'm a good boy?", pause: 1.6 },
    { who: 'player', text: "The best." },
  ],
  key: [
    { who: 'player', text: "Wait. The master key. AEGIS has a master key. It only opens for one person." },
    { who: 'player', text: "Me. My hand. My eye." },
    { who: 'spark', text: "Then we can fix it." },
    { who: 'player', text: "Maybe we can redeem ourselves." },
  ],
  doors: [
    { who: 'player', text: "HALCYON. The satellites are AEGIS. They're mine. I can stand them down." },
    { who: 'halcyon', text: "…I did not know they had a name.", pause: 1.6 },
    { who: 'player', text: "I need the transmitter. Open the doors." },
    { who: 'halcyon', text: "The transmitter is dead. Only the reactor could wake it." },
    { who: 'halcyon', text: "No, Engineer.", pause: 1 },
    { who: 'player', text: "My family. Are they in the vault?" },
    { who: 'halcyon', text: "Return to your pod, Engineer, and I will tell you.", pause: 0.8 },
  ],
  plan: [
    { who: 'spark', text: "Then same plan, better ending. Reactor first — charge the batteries. Then the command module: the transmitter, and your key.", pause: 1.2 },
    { who: 'player', text: "Where's the tram?" },
    { who: 'spark', text: "End of the deck. Not through there. Follow me." },
  ],
  terminal: [
    { who: 'halcyon', text: "I cannot stop the tram, Engineer. I can stop you." },
  ],
} satisfies Record<string, GuideLine[]>;
