import type { Metadata } from "next";
import { Overview } from "../../docs/_shell/overview";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <Overview />;
}
