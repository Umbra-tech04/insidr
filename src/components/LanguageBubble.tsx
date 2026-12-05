import { BubblePhoto } from "@/components/BubblePhoto";
import { languageFlag, languageName } from "@/lib/ui/languages";

type Props = {
  code: string;
  size: number;
  /** Chosen: an amber ring over the flag, or the solid amber bubble when the language has no flag. */
  on?: boolean;
  as?: "span" | "li";
  className?: string;
  /** Extras inside the bubble, such as a hidden form value or a remove button. */
  children?: React.ReactNode;
};

/** A language as a round bubble with its country's flag behind the name (flag-icons, MIT). */
export function LanguageBubble({ code, size, on = false, as: Tag = "span", className = "", children }: Props) {
  const flag = languageFlag(code);
  return (
    <Tag
      className={`bubble group relative ${flag ? "isolate" : on ? "is-on" : ""} ${className}`}
      style={{ width: size, height: size }}
    >
      {flag && <BubblePhoto src={flag} on={on} />}
      <span className={flag ? "relative px-1 [text-shadow:0_1px_3px_var(--bg)]" : "px-1"}>{languageName(code)}</span>
      {children}
    </Tag>
  );
}
