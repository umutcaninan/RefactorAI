import React from "react";
import { Issue } from "../types";
import { AlertTriangle, AlertCircle, Info, Copy, Check } from "lucide-react";

interface CodeViewerProps {
  code: string;
  language?: string;
  issues?: Issue[];
  onSelectLine?: (line: number) => void;
  selectedLine?: number | null;
  readonly?: boolean;
}

export function CodeViewer({
  code,
  language = "javascript",
  issues = [],
  onSelectLine,
  selectedLine = null,
  readonly = true,
}: CodeViewerProps) {
  const [copied, setCopied] = React.useState(false);
  const lines = code ? code.split("\n") : ["// Kod bulunamadı."];

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Find issue on a specific line index (1-based index)
  const getLineIssue = (lineNum: number) => {
    return issues.find(
      (issue) => lineNum >= issue.lineStart && lineNum <= issue.lineEnd
    );
  };

  return (
    <div className="relative rounded-xl border border-neutral-800 bg-neutral-950/80 font-mono text-[13px] leading-relaxed text-zinc-300 shadow-2xl overflow-hidden backdrop-blur-sm">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-900/50 px-4 py-2 text-xs text-zinc-500 select-none">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-500/80" />
          <span className="ml-2 font-medium tracking-wide uppercase text-zinc-400">
            {language}
          </span>
          {issues.length > 0 && (
            <span className="ml-2 rounded bg-red-900/30 px-1.5 py-0.5 text-[10px] font-semibold text-red-400">
              {issues.length} Hata Tespit Edildi
            </span>
          )}
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-zinc-400 transition-all hover:bg-neutral-800 hover:text-white active:scale-95 cursor-pointer"
          title="Panoya Kopyala"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-green-400" />
              <span className="text-[11px] text-green-400">Kopyalandı!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span className="text-[11px]">Kopyala</span>
            </>
          )}
        </button>
      </div>

      {/* Code Body */}
      <div className="max-h-[500px] overflow-auto py-3">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((lineText, idx) => {
              const lineNum = idx + 1;
              const issue = getLineIssue(lineNum);
              const isSelected = selectedLine === lineNum;

              // Color classes based on severity
              let lineBgClass = "hover:bg-neutral-900/30";
              let borderClass = "border-l-2 border-transparent";
              let severityIcon = null;

              if (issue) {
                if (issue.severity === "CRITICAL") {
                  lineBgClass = "bg-red-950/20 hover:bg-red-950/30";
                  borderClass = "border-l-2 border-red-500";
                  severityIcon = <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />;
                } else if (issue.severity === "WARNING") {
                  lineBgClass = "bg-amber-950/20 hover:bg-amber-950/30";
                  borderClass = "border-l-2 border-amber-500";
                  severityIcon = <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />;
                } else {
                  lineBgClass = "bg-blue-950/20 hover:bg-blue-950/30";
                  borderClass = "border-l-2 border-blue-500";
                  severityIcon = <Info className="h-3.5 w-3.5 text-blue-400 shrink-0" />;
                }
              }

              if (isSelected) {
                lineBgClass = "bg-indigo-950/30 hover:bg-indigo-950/40";
                borderClass = "border-l-2 border-indigo-500";
              }

              return (
                <React.Fragment key={lineNum}>
                  <tr
                    className={`group transition-colors cursor-pointer ${lineBgClass}`}
                    onClick={() => onSelectLine && onSelectLine(lineNum)}
                  >
                    {/* Line Gutter */}
                    <td className="w-10 select-none border-r border-neutral-850 px-2 text-right text-xs text-zinc-600 font-mono whitespace-nowrap">
                      {lineNum}
                    </td>

                    {/* Left Severity Indicator Icon */}
                    <td className="w-5 pl-2 text-center select-none">
                      {severityIcon}
                    </td>

                    {/* Main Code Line */}
                    <td className={`px-4 whitespace-pre font-mono ${borderClass} transition-all`}>
                      <span className={issue ? "font-medium" : ""}>
                        {lineText || " "}
                      </span>
                    </td>
                  </tr>

                  {/* Expand issue detals directly inline if the line is selected/clicked */}
                  {issue && isSelected && (
                    <tr>
                      <td colSpan={3} className="bg-neutral-900/60 p-4 border-y border-neutral-800 select-text">
                        <div className="ml-15 max-w-3xl rounded-lg border border-neutral-800 bg-neutral-950 p-3.5 shadow-xl">
                          <div className="flex items-center gap-2 mb-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider ${
                                issue.severity === "CRITICAL"
                                  ? "bg-red-500/15 text-red-400 border border-red-500/30"
                                  : issue.severity === "WARNING"
                                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                  : "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                              }`}
                            >
                              {issue.severity === "CRITICAL"
                                ? "KRİTİK HATA"
                                : issue.severity === "WARNING"
                                ? "UYARI"
                                : "ÖNERİ"}
                            </span>
                            <h4 className="font-semibold text-zinc-100 text-sm">
                              {issue.title}
                            </h4>
                          </div>
                          <p className="text-zinc-400 leading-relaxed text-[12.5px] mb-3">
                            {issue.description}
                          </p>
                          <div className="rounded border border-neutral-800/80 bg-neutral-900/40 p-2.5 text-xs">
                            <span className="font-bold text-zinc-300 block mb-1">
                              Önerilen Çözüm Fikri:
                            </span>
                            <p className="text-zinc-400 whitespace-pre-line">
                              {issue.fix}
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
