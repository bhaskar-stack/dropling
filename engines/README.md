# engines

One plain-JS engine per component: its geometry and motion. Engines know nothing about React, so the same engine can drive a vanilla build, React and later other frameworks.

Name each file after its component, in kebab-case (`goo-slider.js`). A part two components share gets a file of its own: `character.js` is the body, face and behaviour Blob and Mascot are both made of.

`npm test` runs the engine tests that sit beside them (`blob.test.js`, `mascot.test.js`, `persona.test.js`) along with core's.
