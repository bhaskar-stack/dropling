import Link from "next/link";

/* A placeholder home until the landing is built in Phase 3: the thesis line and
   the theme tokens, so a light or dark mistake shows up at a glance. */

const swatches = [
  { token: "--gk-color-fg", label: "fg" },
  { token: "--gk-color-muted", label: "muted" },
  { token: "--gk-color-line", label: "line" },
  { token: "--gk-color-edge", label: "edge" },
  { token: "--gk-color-surface", label: "surface" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-10 px-6 py-24 font-sans">
      <header className="flex flex-col gap-3">
        <p className="text-sm text-muted">Goo Kit · working name</p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance">
          Components where things that belong together{" "}
          <span className="text-muted">stick together</span>.
        </h1>
        <Link href="/overview" className="w-fit rounded-full bg-fg px-4 py-1.5 text-sm font-medium text-bg hover:opacity-90">
          See the components
        </Link>
      </header>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {swatches.map(({ token, label }) => (
          <li key={token} className="flex flex-col gap-2">
            <span
              className="aspect-square rounded-xl border border-line"
              style={{ background: `var(${token})` }}
            />
            <span className="font-mono text-xs text-muted">{label}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
