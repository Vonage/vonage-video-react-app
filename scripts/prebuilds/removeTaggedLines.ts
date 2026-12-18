/**
 * Removes the Markdown lines that contain `tag`. When a removal would leave two blank lines in a
 * row, one of them goes too, so the result keeps Prettier's formatting.
 */
function removeTaggedLines({ text, tag }: { text: string; tag: string }): string {
  const keptLines: string[] = [];
  let isAfterRemovedLine = false;
  text.split('\n').forEach(function keepUntaggedLine(line) {
    if (line.includes(tag)) {
      isAfterRemovedLine = true;
      return;
    }
    const isPreviousLineBlank = (keptLines.at(-1) ?? '').trim() === '';
    const isDoubledBlankLine = isAfterRemovedLine && line.trim() === '' && isPreviousLineBlank;
    isAfterRemovedLine = false;
    if (isDoubledBlankLine) return;
    keptLines.push(line);
  });
  return keptLines.join('\n');
}

export default removeTaggedLines;
