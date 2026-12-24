# Brain Glitch

Ten optical illusions on an old TV, made for [Tinkerbin](https://tinkerbin.co.uk).

Each channel shows one illusion and tells you what to try. Turn the knob to weaken the trick until your brain stops falling for it, say whether it fooled you, and read a short, kid-friendly explanation of why it works.

- **Channels:** Ghost Colours (afterimage), Vanishing Dots (motion-induced blindness), Spinning Wheels (peripheral drift), Ghost Spots (Hermann grid), Sparkle Grid (scintillating grid), Green Chaser (lilac chaser), Stepping Feet, Fading Colours (Troxler fading), Invisible Triangle (Kanizsa) and Floating Disc (Ouchi).
- **Calm mode** slows the moving illusions down and turns off the channel-change static.
- **End of broadcast** shows how many channels fooled you, with Watch again.

Play it at **https://plan2pixel.github.io/brain-glitch/**

Works in a sandboxed iframe, on phones and in the 16:9 Tinkerbin player. Best score in `localStorage`, sound after the first tap with a mute button, and pause with ❚❚, P or Esc. Left and right arrow keys change channel.

```bash
npm install
npm run dev
npm run build
```

Vite and TypeScript with no runtime libraries. MIT licence.
