import type { GuideLine } from '../../game/guided';

// The locked script is in docs/level-3/script.md. Heat lines are reserved for the squad pass.
export const lines = {
  arrival: [
    { who: 'spark', text: 'This was all underwater until you pulled the plug.' },
  ],
  open: [
    { who: 'spark', text: "There's a control room ahead. We can spot the freight lift from there." },
  ],
  pipe: [
    { who: 'spark', text: "That pipe's full of coolant. Shoot it." },
  ],
  quiet: [
    { who: 'spark', text: "You're absolutely right." },
    { who: 'player', text: "I didn't say anything." },
    { who: 'spark', text: "Sorry… old habit." },
  ],
  window: [
    { who: 'spark', text: "Foundry loader. They call it Titan. Eight metres of 'please don't notice us.'" },
    { who: 'spark', text: "See the gate it just passed? That's the freight lift. It needs an amber card. Try the repair line." },
  ],
  gallery: [
    { who: 'spark', text: "Casting floor's through here. The lift's on the far side." },
  ],
  issue: [
    { who: 'spark', text: "Quench gun. Liquid nitrogen. Freeze them, then switch guns and shatter them." },
    { who: 'spark', text: "And it runs cold. Finally, a gun HALCYON won't complain about." },
  ],
  floor: [
    { who: 'spark', text: "That's all of them. The repair line's through that big door. Our amber card should be in there." },
  ],
  crushed: [
    { who: 'spark', text: "Something big stepped on the button. There's another one up in the crane cab." },
  ],
  opened: [
    { who: 'spark', text: "The big door's open! Come on, let's go get that amber card." },
  ],
  amber: [
    { who: 'spark', text: "That's it. That's the key to the freight lift." },
  ],
  // He isn't owning up to something he hid: seeing it brings the memory back, and he says so.
  satellite: [
    { who: 'spark', text: "Engineer… what is that?" },
    { who: 'player', text: "I don't… Wait. I know this. I've had my hands inside one.", pause: 0.9 },
    { who: 'player', text: "…That's one of mine.", pause: 0.4 },
    { who: 'spark', text: "One of your what?" },
    { who: 'player', text: "AEGIS. Satellites, built to stop missiles. They see the heat of a launch, and they ram it. I built them. All of them." },
    { who: 'spark', text: "You never told me." },
    { who: 'player', text: "I didn't remember. Not until I saw it.", pause: 0.5 },
    { who: 'spark', text: "The things out there are… yours?" },
    { who: 'player', text: "They were Earth's shield." },
    { who: 'spark', text: "But we're not a missile." },
    { who: 'player', text: "No. We're just warm." },
    { who: 'player', text: "They killed those people, SPARK. My satellites." },
    { who: 'player', text: "…Why are they still running? It's been eleven years." },
    { who: 'spark', text: "So that's why Chief Briggs wanted you at the transmitter." },
    { who: 'player', text: "It doesn't just call Earth. It commands them. If we get it running, we can stand them down." },
    { who: 'spark', text: "So we call Earth — and switch off the sky." },
  ],
  notice: [
    { who: 'halcyon', text: "That is far enough, Engineer." },
    { who: 'spark', text: "…It noticed us." },
  ],
  freeze: [
    { who: 'spark', text: "Use the quench gun! Freeze it solid, then hit it with a charged wrench." },
  ],
  core: [
    { who: 'spark', text: "Its chest plate's off! Shoot the core!" },
  ],
  fallen: [
    { who: 'halcyon', text: "That unit was built to help people. So was I." },
    { who: 'spark', text: "The gate's open. Get on the freight lift and hit the green button." },
  ],
  lift: [
    { who: 'player', text: "Release the brake. Make no mistakes." },
    { who: 'spark', text: "…Did you just prompt me?" },
    { who: 'halcyon', text: "There is only one thing up there warm enough to matter. I will not let you near it." },
  ],
  heat: [
    { who: 'halcyon', text: "Please cool down, Engineer. I would rather send units than lose sleepers." },
    { who: 'halcyon', text: "Every degree you add is a risk to fourteen hundred people. More units are coming." },
    { who: 'spark', text: "We bring the heat, HALCYON brings friends." },
  ],
} satisfies Record<string, GuideLine[]>;
