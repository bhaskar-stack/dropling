"use client";

/*
  Side Nav, the React shell. A list of links, in groups if there are enough of
  them to need it, with the page you're on marked by a drop of ink on the rail
  and a soft wash behind its name. With rail off it's the wash alone, for rows
  that have an icon of their own, or for a list of messages, where each row is
  a face, a name and the first lines. Both travel when you go somewhere else
  (engines/side-nav.js); until the engine starts, CSS draws them in place, so
  the first paint is already right.

  They're real links, so they open in a new tab, can be copied, and are read
  out as the way round the app. Your router's own link goes in `link`, and
  `current` is the address you're on: that's all it needs to know.
*/

import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ElementType, type MouseEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { sideNav } from "../../engines/side-nav.js";
import "./side-nav.css";

export interface SideNavItem {
  href: string;
  label: ReactNode;
  /** Before the name: an icon, or in a row with a detail or a preview, a picture or initials. */
  icon?: ReactNode;
  /** A short word in a tag after the name, like "New". */
  badge?: ReactNode;
  /** At the end of the row: a count, or a time. */
  meta?: ReactNode;
  /** A line under the name: a message's subject, say. */
  detail?: ReactNode;
  /** And up to two lines under that. */
  preview?: ReactNode;
  /** Listed, but can't be opened yet. */
  disabled?: boolean;
}

export interface SideNavGroup {
  title?: string;
  items: SideNavItem[];
}

export interface SideNavProps {
  groups: SideNavGroup[];
  /** The href of the page you're on. */
  current?: string;
  /** The dots and the line down the side. Turn it off for rows with icons, or a list of messages. */
  rail?: boolean;
  /** What each link is drawn with: your router's Link. It's given href, and should pass the rest on to its <a>. */
  link?: ElementType;
  /** As a link is followed. Call event.preventDefault() to go there yourself. A click that opens a new tab doesn't count. */
  onNavigate?: (href: string, event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  style?: CSSProperties;
  /** Names the navigation, to tell it from the others on the page. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "dl-side-nav";

export function SideNav({ groups, current, rail = true, link: Link = "a", onNavigate, className = "", style, ...aria }: SideNavProps) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const api = useRef<ReturnType<typeof sideNav> | null>(null);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, sideNav, { prefix: PREFIX, rail });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [rail]);
  useLayoutEffect(() => { api.current?.update(); }, [current, groups]);

  const follow = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) onNavigate?.(href, e);
  };

  return (
    <nav ref={root} data-rail={rail ? undefined : "off"} className={`${PREFIX} ${className}`.trim()} style={style} {...aria}>
      <svg className={`${PREFIX}-wash`} aria-hidden="true"><g><line /><rect /><rect /></g></svg>
      {groups.map((group, g) => (
        <div key={group.title ?? g} className={`${PREFIX}-group`}>
          {group.title && <p id={`${id}-${g}`} className={`${PREFIX}-title`}>{group.title}</p>}
          {/* said outright, since Safari stops calling a list one once its bullets are gone */}
          <ul role="list" aria-labelledby={group.title && `${id}-${g}`} className={`${PREFIX}-list`}>
            {group.items.map(({ href, label, icon, badge, meta, detail, preview, disabled }) => {
              const part = (name: string, what: ReactNode) => what != null && <span className={`${PREFIX}-${name}`}>{what}</span>;
              const name = <>{part("label", label)}{part("badge", badge)}{part("meta", meta)}</>;
              const tall = detail != null || preview != null;
              const inside = <>{part("icon", icon)}{tall ? <span className={`${PREFIX}-text`}><span className={`${PREFIX}-name`}>{name}</span>{part("detail", detail)}{part("preview", preview)}</span> : name}</>;
              const look = { className: `${PREFIX}-link`, "data-tall": tall ? "" : undefined };
              return (
                <li key={href} className={`${PREFIX}-item`}>
                  {rail && <span className={`${PREFIX}-dot`} aria-hidden="true" />}
                  {disabled
                    ? <a role="link" aria-disabled="true" {...look}>{inside}</a>
                    : (
                      <Link href={href} aria-current={href === current ? "page" : undefined} {...look}
                        onClick={(e: MouseEvent<HTMLAnchorElement>) => follow(href, e)}>
                        {inside}
                      </Link>
                    )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {rail && <svg className={`${PREFIX}-drop`} aria-hidden="true"><g><line /><circle r="0" /><circle r="0" /></g></svg>}
    </nav>
  );
}
