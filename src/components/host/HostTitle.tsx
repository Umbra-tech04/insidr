/** The heading every host page starts with. The one-line lead is rendered under it by the page. */
export function HostTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="display text-[clamp(34px,4.4vw,58px)] tracking-tight">{children}</h1>;
}

export function Lead({ children }: { children: React.ReactNode }) {
  return <p className="-mt-2 max-w-[62ch] text-lg text-soft">{children}</p>;
}
