import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { getDocumentationFiles } from '../utils/unityBundle';

/** Safe, dependency-free React renderer for a clean subset of Markdown (no raw HTML injection). */
function renderMarkdownBlocks(content: string) {
  const lines = content.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let keyCounter = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      nodes.push(
        <pre key={keyCounter++} className="my-3 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs font-mono leading-relaxed text-slate-800">
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Markdown table
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
      const headerCells = line.split('|').slice(1, -1).map((c) => c.trim());
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(lines[i].split('|').slice(1, -1).map((c) => c.trim()));
        i++;
      }
      nodes.push(
        <div key={keyCounter++} className="my-4 overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-700">
              <tr>
                {headerCells.map((cell, ci) => (
                  <th key={ci} className="px-3 py-2">{renderInline(cell)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bodyRows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-slate-700 align-top">{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (line.startsWith('# ')) {
      nodes.push(
        <h2 key={keyCounter++} className="font-display text-3xl font-bold text-slate-900 mt-1 mb-3">
          {line.slice(2)}
        </h2>,
      );
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      nodes.push(
        <h3 key={keyCounter++} className="font-display text-xl font-bold text-slate-900 mt-6 mb-2 border-b border-slate-100 pb-1">
          {line.slice(3)}
        </h3>,
      );
      i++;
      continue;
    }
    if (line.startsWith('### ')) {
      nodes.push(
        <h4 key={keyCounter++} className="text-sm font-semibold text-slate-900 mt-4 mb-1.5">
          {line.slice(4)}
        </h4>,
      );
      i++;
      continue;
    }
    if (line.startsWith('> ')) {
      nodes.push(
        <blockquote key={keyCounter++} className="my-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm italic text-slate-700">
          {renderInline(line.slice(2))}
        </blockquote>,
      );
      i++;
      continue;
    }
    if (/^\s*- /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*- /.test(lines[i])) {
        items.push(lines[i].replace(/^\s*- /, ''));
        i++;
      }
      nodes.push(
        <ul key={keyCounter++} className="my-2 list-disc pl-5 space-y-1 text-sm text-slate-700">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ''));
        i++;
      }
      nodes.push(
        <ol key={keyCounter++} className="my-2 list-decimal pl-5 space-y-1 text-sm text-slate-700">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>,
      );
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    nodes.push(
      <p key={keyCounter++} className="my-2 text-sm leading-relaxed text-slate-700">
        {renderInline(line)}
      </p>,
    );
    i++;
  }
  return nodes;
}

function renderInline(text: string): React.ReactNode {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, idx) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      const inner = tok.slice(2, -2);
      if (inner.startsWith('`') && inner.endsWith('`')) {
        return (
          <code key={idx} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px] font-semibold text-slate-900">
            {inner.slice(1, -1)}
          </code>
        );
      }
      return <strong key={idx} className="font-semibold text-slate-900">{inner}</strong>;
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code key={idx} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px] text-slate-900">
          {tok.slice(1, -1)}
        </code>
      );
    }
    return tok;
  });
}

export function DocsView() {
  const docs = useMemo(() => getDocumentationFiles(), []);
  const [selectedName, setSelectedName] = useState<string>(docs[0]?.name || '');
  const [copied, setCopied] = useState(false);

  const activeDoc = docs.find((d) => d.name === selectedName) ?? docs[0];

  const handleCopy = async () => {
    if (!activeDoc) return;
    try {
      await navigator.clipboard.writeText(activeDoc.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be restricted in sandbox
    }
  };

  const handleDownload = () => {
    if (!activeDoc) return;
    const blob = new Blob([activeDoc.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeDoc.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          Documentación Oficial (/PANENKA90/Docs/)
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
          Los 9 documentos obligatorios de la Etapa 1, leídos directamente desde la carpeta real del proyecto Unity.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <nav className="lg:col-span-3 rounded-lg border border-slate-200 bg-white overflow-hidden h-fit" aria-label="Archivos de documentación">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-600 tabular-nums">
            {docs.length} documentos Markdown
          </div>
          <div className="divide-y divide-slate-100">
            {docs.map((doc) => {
              const active = doc.name === activeDoc?.name;
              return (
                <button
                  key={doc.name}
                  type="button"
                  onClick={() => setSelectedName(doc.name)}
                  className={`w-full text-left px-4 py-2.5 text-xs font-mono transition-colors truncate ${
                    active
                      ? 'bg-[#0b5d3b]/10 text-[#0b5d3b] font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {doc.name}
                </button>
              );
            })}
          </div>
        </nav>

        <article className="lg:col-span-9 rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
            <span className="font-mono text-xs text-slate-600">{activeDoc?.path}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#0b5d3b]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar .md
              </button>
            </div>
          </div>
          <div className="p-6 max-w-none">{activeDoc && renderMarkdownBlocks(activeDoc.content)}</div>
        </article>
      </div>
    </div>
  );
}
