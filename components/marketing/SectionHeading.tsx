import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  sub?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
  align = "left",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
        {title}
      </h2>
      {sub && <p className="mt-3 text-base leading-relaxed text-ink-soft sm:text-lg">{sub}</p>}
    </div>
  );
}
