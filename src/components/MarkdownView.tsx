import React from "react";

interface MarkdownViewProps {
  content: string;
}

export function MarkdownView({ content }: MarkdownViewProps) {
  if (!content) return <p className="text-zinc-500 italic">Açıklama mevcut değil.</p>;

  // A very clean, robust step-by-step custom parser for Markdown blocks to JSX
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let currentBlock: "list" | "code" | null = null;
  let codeBuffer: string[] = [];
  let codeLang = "javascript";
  let listItems: string[] = [];

  const parseInlineStyles = (text: string) => {
    // Escape or simple bolding/italics and code spans
    // Simple bold regex: **bold**
    // Inline code regex: `code`
    const parts: React.ReactNode[] = [];
    let currentText = text;
    let uniqueId = 0;

    // A tiny helper to split text and inject components
    const formatRegex = /(\*\*.*?\*\*|`.*?`)/g;
    const pieces = currentText.split(formatRegex);

    return pieces.map((piece, i) => {
      if (piece.startsWith("**") && piece.endsWith("**")) {
        return (
          <strong key={i} className="font-bold text-zinc-100">
            {piece.slice(2, -2)}
          </strong>
        );
      } else if (piece.startsWith("`") && piece.endsWith("`")) {
        return (
          <code key={i} className="bg-neutral-800 text-indigo-300 font-mono text-[12px] px-1.5 py-0.5 rounded-md border border-neutral-700/55">
            {piece.slice(1, -1)}
          </code>
        );
      }
      return piece;
    });
  };

  const renderList = (items: string[], key: number) => {
    return (
      <ul key={`list-${key}`} className="list-disc list-inside space-y-2 my-3 pl-4 text-zinc-300 text-sm leading-relaxed">
        {items.map((item, i) => (
          <li key={i} className="marker:text-indigo-400">
            {parseInlineStyles(item)}
          </li>
        ))}
      </ul>
    );
  };

  const renderCodeBlock = (lines: string[], lang: string, key: number) => {
    return (
      <div key={`code-${key}`} className="my-4 rounded-lg border border-neutral-800 bg-neutral-950/90 font-mono text-xs text-zinc-300 overflow-hidden">
        <div className="bg-neutral-900 px-4 py-1.5 text-[10px] text-zinc-500 font-medium uppercase tracking-wider flex justify-between items-center select-none border-b border-neutral-800">
          <span>{lang || "code"}</span>
        </div>
        <pre className="p-4 overflow-x-auto whitespace-pre leading-relaxed font-mono">
          <code>{lines.join("\n")}</code>
        </pre>
      </div>
    );
  };

  let elementKey = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Handle Code Blocks opening and closing
    if (line.trim().startsWith("```")) {
      if (currentBlock === "code") {
        // Close code block
        elements.push(renderCodeBlock(codeBuffer, codeLang, elementKey++));
        codeBuffer = [];
        currentBlock = null;
      } else {
        // Open code block
        currentBlock = "code";
        codeLang = line.replace("```", "").trim() || "snippet";
      }
      continue;
    }

    if (currentBlock === "code") {
      codeBuffer.push(line);
      continue;
    }

    // Handle Unordered Lists
    const isListItem = line.trim().startsWith("- ") || line.trim().startsWith("* ");
    if (isListItem) {
      if (currentBlock !== "list") {
        currentBlock = "list";
        listItems = [];
      }
      listItems.push(line.trim().substring(2));
      continue;
    } else {
      if (currentBlock === "list") {
        elements.push(renderList(listItems, elementKey++));
        listItems = [];
        currentBlock = null;
      }
    }

    // Handle Empty lines
    if (line.trim() === "") {
      elements.push(<div key={`space-${elementKey++}`} className="h-2" />);
      continue;
    }

    // Handle Headers
    if (line.startsWith("# ")) {
      elements.push(
        <h1 key={`h1-${elementKey++}`} className="text-xl md:text-2xl font-bold text-white mt-6 mb-3 tracking-tight border-b border-neutral-800 pb-2">
          {parseInlineStyles(line.substring(2))}
        </h1>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2 key={`h2-${elementKey++}`} className="text-base md:text-lg font-bold text-white mt-5 mb-3 tracking-tight flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
          {parseInlineStyles(line.substring(3))}
        </h2>
      );
    } else if (line.startsWith("### ")) {
      elements.push(
        <h3 key={`h3-${elementKey++}`} className="text-sm md:text-base font-semibold text-zinc-100 mt-4 mb-2">
          {parseInlineStyles(line.substring(4))}
        </h3>
      );
    } else {
      // Regular Paragraph text or custom quoting
      if (line.trim().startsWith("> ")) {
        elements.push(
          <blockquote key={`quote-${elementKey++}`} className="border-l-4 border-indigo-500/50 bg-indigo-950/10 px-4 py-2 my-3 rounded-r-md text-zinc-400 text-sm italic">
            {parseInlineStyles(line.substring(2))}
          </blockquote>
        );
      } else {
        elements.push(
          <p key={`p-${elementKey++}`} className="text-zinc-300 text-sm leading-relaxed my-2 select-text font-sans">
            {parseInlineStyles(line)}
          </p>
        );
      }
    }
  }

  // Cleanup lists if open at end of loop
  if (currentBlock === "list" && listItems.length > 0) {
    elements.push(renderList(listItems, elementKey++));
  }
  if (currentBlock === "code" && codeBuffer.length > 0) {
    elements.push(renderCodeBlock(codeBuffer, codeLang, elementKey++));
  }

  return <div className="space-y-1">{elements}</div>;
}
