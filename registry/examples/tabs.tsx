import { Tabs } from "@/dropling/components/tabs/tabs";

export function Listing() {
  return (
    <Tabs
      aria-label="About this flat"
      items={[
        { value: "about", label: "About", content: <p>Two bedrooms above a bakery in Alfama.</p> },
        { value: "rules", label: "House rules", content: <p>Quiet after 10 pm.</p> },
      ]}
    />
  );
}
