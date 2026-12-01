/**
 * Removes the Markdown lines whose text starts with `tag`, after an optional heading, list,
 * numbered-list, quote or table marker. When a removal would leave two blank lines in a row, one
 * of them goes too, so the result keeps Prettier's formatting.
 */
function removeTaggedLines({ text, tag }: { text: string; tag: string }): string {
  const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const taggedLinePattern = new RegExp(
    `^\\s*(?:#{1,6}\\s+|[-*+]\\s+|\\d+[.)]\\s+|>\\s*|\\|\\s*)?${escapedTag}`
  );
  const keptLines: string[] = [];
  let isAfterRemovedLine = false;
  text.split('\n').forEach(function keepUntaggedLine(line) {
    if (taggedLinePattern.test(line)) {
      isAfterRemovedLine = true;
      return;
    }
    const isPreviousLineBlank =
      keptLines.length === 0 || keptLines[keptLines.length - 1].trim() === '';
    const isDoubledBlankLine = isAfterRemovedLine && line.trim() === '' && isPreviousLineBlank;
    isAfterRemovedLine = false;
    if (isDoubledBlankLine) return;
    keptLines.push(line);
  });
  return keptLines.join('\n');
}

export default removeTaggedLines;
