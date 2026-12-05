import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

export function TopBar() {
  return (
    <header className="topbar">
      <Link href="/" className="mark">
        insidrs
      </Link>
      <nav className="topnav" aria-label="Main">
        <ThemeToggle />
        <Link href="/">I&apos;m visiting</Link>
        <Link href="/host">I&apos;m hosting</Link>
      </nav>
    </header>
  );
}
