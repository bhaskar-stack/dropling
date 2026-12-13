# engines

One plain-JS engine per component: its geometry and motion. Engines know nothing about React, so the same engine can drive a vanilla build, React and later other frameworks.

Name each file after its component, in kebab-case (`goo-slider.js`).

`npm test` runs the engine tests that sit beside them (`blob.test.js`) along with core's.
