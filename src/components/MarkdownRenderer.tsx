import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={keyIdx++}
          className="font-mono text-[0.85em] px-1.5 py-0.5 rounded bg-[#101010] border border-[#242424] text-[#A3FF12]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={keyIdx++} className="font-semibold text-[#F5F5F5]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={keyIdx++} className="italic text-[#D4D4D4]">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  if (!content.trim()) {
    return <p className="text-sm text-[#A0A0A0]">No notes recorded yet.</p>;
  }

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      elements.push(
        <div key={blockKey++} className="my-3 rounded-lg bg-[#0A0A0A] border border-[#242424] overflow-hidden">
          {lang && (
            <div className="px-3 py-1.5 text-xs font-mono text-[#A0A0A0] border-b border-[#242424]">
              {lang}
            </div>
          )}
          <pre className="p-3 overflow-x-auto text-xs font-mono text-[#E5E5E5] leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={blockKey++} className="text-sm font-semibold text-[#F5F5F5] mt-4 mb-1.5">
          {renderInline(line.slice(4))}
        </h4>
      );
      i += 1;
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={blockKey++} className="text-base font-semibold text-[#F5F5F5] mt-4 mb-2">
          {renderInline(line.slice(3))}
        </h3>
      );
      i += 1;
      continue;
    }
    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={blockKey++} className="text-lg font-bold text-[#F5F5F5] mt-4 mb-2">
          {renderInline(line.slice(2))}
        </h2>
      );
      i += 1;
      continue;
    }

    // Bullet lists
    if (/^\s*[-*]\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        listItems.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i += 1;
      }
      elements.push(
        <ul key={blockKey++} className="list-disc pl-5 my-2 space-y-1 text-sm text-[#D4D4D4]">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered lists
    if (/^\s*\d+\.\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        listItems.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      elements.push(
        <ol key={blockKey++} className="list-decimal pl-5 my-2 space-y-1 text-sm text-[#D4D4D4]">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Paragraph
    elements.push(
      <p key={blockKey++} className="text-sm text-[#D4D4D4] leading-relaxed my-1.5">
        {renderInline(line)}
      </p>
    );
    i += 1;
  }

  return <div className={`space-y-1 ${className}`}>{elements}</div>;
};
