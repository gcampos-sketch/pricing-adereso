import { safeGuideUrl } from './commercial-guides';
import type { GuideBlock, GuideText } from './commercial-guides';

export function notionGuideText(value: unknown): GuideText[] {
  if (!Array.isArray(value)) return [];
  return value.map(run => {
    const href = safeGuideUrl(run.href ?? run.text?.link?.url);
    return {
      text: typeof run.plain_text === 'string' ? run.plain_text : typeof run.text?.content === 'string' ? run.text.content : '',
      ...(run.annotations?.bold ? { bold: true } : {}),
      ...(run.annotations?.italic ? { italic: true } : {}),
      ...(run.annotations?.underline ? { underline: true } : {}),
      ...(run.annotations?.strikethrough ? { strike: true } : {}),
      ...(run.annotations?.code ? { code: true } : {}),
      ...(href ? { href } : {}),
    };
  });
}

const mediaTypes = new Set(['bookmark', 'link_preview', 'embed', 'video', 'image', 'file', 'pdf', 'audio']);

export function notionGuideBlock(id: string, type: string, content: any, pageId: string): GuideBlock {
  const block: GuideBlock = { id, type, text: notionGuideText(content.rich_text ?? content.caption), children: [] };
  if (type === 'table_row') block.cells = Array.isArray(content.cells) ? content.cells.map(notionGuideText) : [];
  if (type === 'to_do') block.checked = content.checked === true;
  if (mediaTypes.has(type)) {
    // Notion-hosted files expire. Link to their stable block without storing a signed URL.
    const pinnedFile = content.file || content.file_upload
      ? 'https://www.notion.so/' + pageId.replaceAll('-', '') + '#' + id.replaceAll('-', '')
      : undefined;
    const url = safeGuideUrl(pinnedFile ?? content.url ?? content.external?.url);
    if (url) block.url = url;
  }
  if (type === 'link_to_page' && typeof content.page_id === 'string') {
    block.url = 'https://www.notion.so/' + content.page_id.replaceAll('-', '');
  }
  return block;
}
