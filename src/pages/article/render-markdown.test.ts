import { describe, expect, it } from 'vitest';
import { renderArticleMarkdown } from './render-markdown';

describe('renderArticleMarkdown', () => {
  it('renders standard markdown headings, emphasis, lists, and safe links', () => {
    const html = renderArticleMarkdown('# Title\n\n**Bold** and [Conduit](https://example.com)\n\n- One\n- Two');

    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<strong>Bold</strong>');
    expect(html).toContain('<a href="https://example.com">Conduit</a>');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>One</li>');
  });

  it('strips scripts, inline event handlers, iframes, and javascript URLs', () => {
    const xssPayload = [
      '<script>window.__xss = true</script>',
      '<img src="x" onerror="alert(1)">',
      '<iframe src="https://evil.test"></iframe>',
      '[Click me](javascript:alert(1))',
    ].join('\n\n');

    const html = renderArticleMarkdown(xssPayload);

    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('javascript:');
  });
});
