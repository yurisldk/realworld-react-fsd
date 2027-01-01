import DOMPurify from 'dompurify';
import { Marked } from 'marked';

const markdown = new Marked({
  gfm: true,
  breaks: false,
});

export function renderArticleMarkdown(source: string): string {
  const rawHtml = markdown.parse(source, { async: false });
  return DOMPurify.sanitize(rawHtml);
}
