import React from "react";

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="px-1.5 py-0.5 rounded bg-[#1E294D] text-[#7DD3FC] font-mono text-[12px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

export function MarkdownText({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-[14px] leading-relaxed text-[#E2E8F0]">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\n/, "");
          return (
            <pre
              key={`code-${segIdx}`}
              className="p-3 rounded-xl bg-[#070A16] border border-[#1F2847] overflow-x-auto text-[12px] font-mono text-[#7DD3FC] leading-relaxed"
            >
              <code>{inner.trim()}</code>
            </pre>
          );
        }

        const lines = segment.split("\n");
        const blocks: React.ReactNode[] = [];
        let listBuffer: { ordered: boolean; items: string[] } | null = null;

        const flushList = (keySuffix: number) => {
          if (!listBuffer) return;
          if (listBuffer.ordered) {
            blocks.push(
              <ol key={`ol-${segIdx}-${keySuffix}`} className="list-decimal pl-5 space-y-1">
                {listBuffer.items.map((item, i) => (
                  <li key={i}>{renderInline(item, `ol-${segIdx}-${keySuffix}-${i}`)}</li>
                ))}
              </ol>
            );
          } else {
            blocks.push(
              <ul key={`ul-${segIdx}-${keySuffix}`} className="list-disc pl-5 space-y-1">
                {listBuffer.items.map((item, i) => (
                  <li key={i}>{renderInline(item, `ul-${segIdx}-${keySuffix}-${i}`)}</li>
                ))}
              </ul>
            );
          }
          listBuffer = null;
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(lineIdx);
            return;
          }
          const bulletMatch = /^[-*•]\s+(.*)$/.exec(line);
          const orderedMatch = /^\d+\.\s+(.*)$/.exec(line);
          if (bulletMatch) {
            if (!listBuffer || listBuffer.ordered) {
              flushList(lineIdx);
              listBuffer = { ordered: false, items: [] };
            }
            listBuffer.items.push(bulletMatch[1]);
          } else if (orderedMatch) {
            if (!listBuffer || !listBuffer.ordered) {
              flushList(lineIdx);
              listBuffer = { ordered: true, items: [] };
            }
            listBuffer.items.push(orderedMatch[1]);
          } else {
            flushList(lineIdx);
            blocks.push(
              <p key={`p-${segIdx}-${lineIdx}`}>
                {renderInline(line, `p-${segIdx}-${lineIdx}`)}
              </p>
            );
          }
        });
        flushList(lines.length);

        return <React.Fragment key={`seg-${segIdx}`}>{blocks}</React.Fragment>;
      })}
    </div>
  );
}
