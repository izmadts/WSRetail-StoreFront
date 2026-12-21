/**
 * Store policy pages (WSRetail Settings > Ecommerce > Policies). The text is
 * plain text: a line starting "## " (or "# ") is a heading, "- " or "* " a
 * list item, and a blank line starts a new paragraph. No HTML is rendered.
 */

/** Pages proxy.ts keeps open in coming soon mode (Google and Meta check them). */
export const POLICY_SLUGS = ['return-policy', 'shipping-policy', 'privacy-policy', 'terms'] as const;

export type PolicyBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] };

export function parsePolicy(content: string): PolicyBlock[] {
  const blocks: PolicyBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join('\n') });
    if (list.length) blocks.push({ type: 'list', items: list });
    paragraph = [];
    list = [];
  };

  for (const raw of content.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    const heading = /^#{1,3}\s+(.*)$/.exec(line);
    const item = /^[-*]\s+(.*)$/.exec(line);
    if (!line) {
      flush();
    } else if (heading) {
      flush();
      blocks.push({ type: 'heading', text: heading[1] });
    } else if (item) {
      if (paragraph.length) flush();
      list.push(item[1]);
    } else {
      if (list.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}
