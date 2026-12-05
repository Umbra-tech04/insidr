/** A square with the first letter of a name: stands in for a guest's (or a photo-less host's) face. */
export function Initial({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <i
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
      className="display grid shrink-0 place-items-center bg-fg not-italic text-on"
    >
      {name.trim()[0]?.toUpperCase()}
    </i>
  );
}
