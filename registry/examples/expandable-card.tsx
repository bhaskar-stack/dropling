import { ExpandableCard } from "@/dropling/components/expandable-card/expandable-card";

export function Trips() {
  return (
    <ExpandableCard
      aria-label="Trips"
      columns={2}
      items={[
        { label: "Lisbon", card: <p>Lisbon, 3 nights</p>, title: "Lisbon", detail: <p>Alfama flat, 12 to 15 May. Check-in from 3 pm.</p> },
        { label: "Porto", card: <p>Porto, 2 nights</p>, title: "Porto", detail: <p>Riverside room, 15 to 17 May. Breakfast included.</p> },
      ]}
    />
  );
}
