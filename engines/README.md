# engines

One plain-JS engine per component: its geometry and motion. Engines know nothing about React, so the same engine can drive a vanilla build, React and later other frameworks.

Name each file after its component, in kebab-case (`slider.js`). A part two components share gets a file of its own: `creature.js` is how Mascot and Blob are lit, their face, and the pose for each state; `alive.js` is what brings them to life, and `voice.js` is what they sound like.

`npm test` runs the engine tests that sit beside them (`blob.test.js`, `mascot.test.js`, `alive.test.js`, `persona.test.js`) along with core's.
