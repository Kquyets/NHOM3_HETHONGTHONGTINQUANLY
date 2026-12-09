"use client";

type MarkdownSize = "compact" | "full";

function renderBoldParts(text: string) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, idx) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={idx} style={{ color: "var(--color-fg)" }}>
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

export function AiMarkdown({ content, size = "full" }: { content: string; size?: MarkdownSize }) {
  const isCompact = size === "compact";
  const lines = content.split("\n");

  return (
    <>
      {lines.map((line, idx) => {
        if (line.startsWith("### ")) {
          return (
            <h4
              key={idx}
              style={{
                fontSize: isCompact ? "0.95rem" : "1rem",
                fontWeight: 700,
                margin: isCompact ? "10px 0 4px" : "12px 0 6px",
                color: "var(--color-fg)",
              }}
            >
              {line.replace("### ", "")}
            </h4>
          );
        }

        if (line.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              style={{
                margin: isCompact ? "8px 0" : "10px 0",
                padding: isCompact ? "6px 12px" : "8px 14px",
                borderLeft: "3px solid var(--color-primary)",
                background: "var(--color-primary-light)",
                borderRadius: "0 var(--radius-sm, 4px) var(--radius-sm, 4px) 0",
                fontSize: isCompact ? "0.85rem" : "0.88rem",
                color: "var(--color-fg-2)",
              }}
            >
              {line.replace("> ", "")}
            </blockquote>
          );
        }

        if (line.startsWith("- ")) {
          return (
            <div
              key={idx}
              style={{
                display: "flex",
                gap: isCompact ? "6px" : "8px",
                margin: isCompact ? "3px 0" : "4px 0",
                fontSize: isCompact ? "0.875rem" : "0.92rem",
                lineHeight: isCompact ? 1.5 : 1.55,
              }}
            >
              <span style={{ color: "var(--color-primary)" }}>•</span>
              <div>{renderBoldParts(line.replace("- ", ""))}</div>
            </div>
          );
        }

        if (line.startsWith("  • ")) {
          return (
            <div
              key={idx}
              style={{
                display: "flex",
                gap: isCompact ? "6px" : "8px",
                margin: isCompact ? "2px 0 2px 16px" : "3px 0 3px 20px",
                fontSize: isCompact ? "0.835rem" : "0.875rem",
                color: "var(--color-fg-2)",
                lineHeight: isCompact ? 1.45 : 1.5,
              }}
            >
              <span>◦</span>
              <div>{renderBoldParts(line.replace("  • ", ""))}</div>
            </div>
          );
        }

        if (!line.trim()) {
          return <div key={idx} style={{ height: isCompact ? "6px" : "8px" }} />;
        }

        return (
          <p
            key={idx}
            style={{
              margin: isCompact ? "4px 0" : "6px 0",
              fontSize: isCompact ? "0.875rem" : "0.92rem",
              lineHeight: isCompact ? 1.5 : 1.6,
            }}
          >
            {renderBoldParts(line)}
          </p>
        );
      })}
    </>
  );
}
