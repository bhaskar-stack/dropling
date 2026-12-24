import { Blob } from "@/dropling/components/blob/blob";

/* the same seed always gives the same character, so use something that stays put, like an id */
export function Author({ id, name }: { id: string; name: string }) {
  return (
    <span>
      <Blob seed={id} size={32} /> {name}
    </span>
  );
}
