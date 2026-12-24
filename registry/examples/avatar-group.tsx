import { AvatarGroup } from "@/dropling/components/avatar-group/avatar-group";

export function Attendees() {
  return (
    <AvatarGroup
      label="Going"
      max={4}
      people={[{ name: "Ana Ruiz" }, { name: "Tom Becker" }, { name: "Mei Lin" }, { name: "Omar Said" }, { name: "Priya Nair" }]}
    />
  );
}
