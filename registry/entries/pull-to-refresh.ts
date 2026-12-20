import type { DocsEntry } from "./types";

export const pullToRefreshEntry: DocsEntry = {
  slug: "pull-to-refresh",
  title: "Pull to Refresh",
  category: "Navigation",
  relationships: ["Origin", "Growth"],
  summary: "New things come out of the top edge: a pill of waiting items, or a drop you pull out, pours into the list, one row growing out of each bud.",
  whenToUse: [
    "A feed, an inbox or a list people check again and again, on touch screens first.",
    "Anywhere new content arrives at the top: show what's waiting with waiting, and let people take it when they're ready instead of moving the list under them.",
  ],
  notFor: "Content that changes on its own and should simply appear: a pull is for checking on demand.",
  props: [
    { name: "children", type: "ReactNode", description: "What scrolls." },
    { name: "onRefresh", type: "() => unknown", description: "Runs on a refresh: add the new rows here. Return a promise and the drop hangs until it settles; a rejection shows as a failure." },
    { name: "label", type: "string", description: "Names the scrolling region." },
    { name: "waiting", type: "number", default: "0", description: "How many new items are ready. Above zero, a pill hangs from the top edge; a tap or a pull pours them in." },
    { name: "pillLabel", type: "(n: number) => string", default: "\"3 new\"", description: "The pill's text for a count." },
    { name: "labels", type: "{ refresh?, pull?, release?, refreshing?, done?: (added) => string, failed? }", default: "\"Refresh\" (the bump's name), \"Pull to refresh\", \"Let go to refresh\", \"Refreshing\", \"3 new items\" or \"Up to date\", \"Couldn't refresh\"", description: "The word beside the drop at each step; the outcomes are also said in the live region." },
    { name: "threshold", type: "number", default: "64", description: "Pull this far (px) and letting go refreshes. Capped at 96, where the rubber band still gets to." },
    { name: "haptics", type: "boolean", default: "true", description: "A tick as the drop arms, on devices that can." },
    { name: "ref", type: "Ref<{ refresh(): void }>", description: "refresh() does what a pull does: for a shortcut, a timer, or a button if your app wants one." },
  ],
  // rows: mark each with data-pull-item, or use <PullToRefreshItem>; the ones that appear during a refresh are grown in
  keyboard: [
    { keys: "Tab", action: "Focuses the bump at the edge (it swells), then the scrolling region, so the arrows and Page keys scroll it." },
    { keys: "↑ (at the top)", action: "Pulls past the top: refreshes, or pours in what's waiting." },
    { keys: "Enter / Space", action: "On the bump: refreshes. On the pill: pours in what's waiting." },
  ],
  accessibility: [
    "A pull never needs a drag (WCAG 2.5.7): the bump at the edge is a button named \"Refresh\" with a 48 by 24 hit area, and waiting items come in with a single tap on the pill. A wheel or trackpad scrolled past the top, and ↑ on the focused list at the top, pull too.",
    "The scrolling region is focusable and named by label, so it can be scrolled from the keyboard.",
    "The pill is a real button with its count in words; it leaves the tab order (inert) when nothing is waiting.",
    "A live region (role=\"status\") says \"Refreshing\", then how many new items came in, \"Up to date\" or \"Couldn't refresh\"; set your own with messages.",
    "The goo is drawn only (aria-hidden); new rows are ordinary list items, in the DOM from the start.",
  ],
  reducedMotion: "The content still follows the pull, but the pill and the drop appear and go without stretching, bobbing or shuddering, and new rows are simply there.",
  clip:
    "6 s on a feed: a \"3 new posts\" pill buds out of the top edge while you read; a tap and it pours, three buds dropping into the list " +
    "and a row growing out of each, pushing the rest down, as the pill goes back into the edge.",
  files: [
    "components/pull-to-refresh/pull-to-refresh.tsx",
    "components/pull-to-refresh/pull-to-refresh.css",
    "engines/pull-to-refresh.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
