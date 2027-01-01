import type { DocsEntry } from "./types";

export const sideNavEntry: DocsEntry = {
  slug: "side-nav",
  title: "Side Nav",
  category: "Navigation",
  isNew: true,
  relationships: ["Letting go"],
  summary: "A sidebar whose marker travels to the page you open, so you see which one you left.",
  whenToUse: [
    "The sidebar of an app, a dashboard or a set of docs.",
    "A list of messages beside the one that’s open.",
  ],
  notFor: "Switching panels inside one page: use Tabs.",
  props: [
    { name: "groups", type: "{ title?: string; items: { href: string; label: ReactNode; icon?: ReactNode; badge?: ReactNode; meta?: ReactNode; detail?: ReactNode; preview?: ReactNode; disabled?: boolean }[] }[]", description: "The links, in order. A badge is a short word in a tag, like “New”; meta is a count or a time at the end of the row. A detail and a preview turn the row into a message: the icon becomes a picture or initials, and the preview stops at two lines. A disabled item is listed but can’t be opened." },
    { name: "current", type: "string", description: "The href of the page you’re on." },
    { name: "rail", type: "boolean", default: "true", description: "The dots and the line down the side. Turn it off for rows with icons, or a list of messages: the wash moves on its own." },
    { name: "link", type: "ElementType", default: "\"a\"", description: "What each link is drawn with: your router’s Link. It’s given href, and should pass the rest on to its <a>." },
    { name: "onNavigate", type: "(href: string, event: MouseEvent) => void", description: "As a link is followed, to close a mobile menu, say. Call event.preventDefault() to go there yourself. A click that opens a new tab doesn’t count." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the navigation, to tell it from the others on the page." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move through the links, skipping ones that can’t be opened." },
    { keys: "Enter", action: "Go to the page." },
  ],
  accessibility: [
    "A <nav> of real links, so they open in a new tab, can be copied, and are listed with the page’s other links.",
    "The page you’re on has aria-current=\"page\", and a wash and darker text as well as the drop, so it never rests on colour alone.",
    "Each group is a list named by its title. An item that can’t be opened is still read out, as unavailable.",
    "The rail, the drop and the wash are hidden from screen readers.",
  ],
  reducedMotion: "The drop and the wash are simply on the new page, with no stretch or neck.",
  clip:
    "6 s loop on a pottery studio’s sidebar: Today to Classes, one row at a time, then a long jump down to Orders " +
    "(the wash stretches across the groups, then lets go), and back to the top.",
};
