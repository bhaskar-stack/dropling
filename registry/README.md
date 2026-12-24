# registry

What another project, or an agent working in one, installs from.

| | |
|---|---|
| `entries/` | One docs entry per component: when to use it, props, keyboard, accessibility |
| `examples/` | One short, type-checked example per component, written as someone using it would |
| `build.mjs` | Writes `registry.json` (for the shadcn CLI) and the pages in `skills/dropling` from the two above. Run it with `npm run registry` |

A component's files aren't listed anywhere by hand: the script follows its imports. Every item carries all it needs instead of depending on a shared "core" item, so installing from a tag or a commit gets one matching set. The CLI skips the files a project already has.

Everything installs into one `dropling/` folder laid out like this repo, because the files import each other by relative path. Items are universal (`registry:item`, every file with a target), so a project needs no `components.json` and no Tailwind.
