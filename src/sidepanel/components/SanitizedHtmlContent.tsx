import { useEffect, useRef } from 'react';
import { renderSanitizedHtml } from '../../infrastructure/html/htmlSanitizer';

interface SanitizedHtmlContentProps {
  html: string;
}

export function SanitizedHtmlContent({ html }: SanitizedHtmlContentProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    renderSanitizedHtml(container, html);
  }, [html]);

  return <div ref={containerRef} className="markdown-body" />;
}
