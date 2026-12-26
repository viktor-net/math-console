// Адаптер к встроенному шрифту PDFKit 0.21. Для простого текста таблиц
// каждый символ кодируется один раз на документ. Карта символов и подмножество
// шрифта остаются у PDFKit, в том числе для поиска и копирования из PDF.
type EmbeddedFont = {
  id: string;
  ascender: number;
  ref(): unknown;
  encode(value: string): [string[], { advanceWidth: number }[]];
};

export function tableText(doc: PDFKit.PDFDocument, size: number) {
  const font = (doc as { _font?: EmbeddedFont })._font;
  // Если библиотека меняет внутренний интерфейс, остаётся стандартная вёрстка.
  if (!font?.encode || !font.ref || !Number.isFinite(font.ascender) || !/^F\d+$/.test(font.id)) return;
  const baseline = size * font.ascender / 1000;
  const widths: number[] = [];
  const codes: string[] = [];
  // Составные знаки, сложные системы письма и другие символы передаём
  // стандартному обработчику целиком, сохраняя контекст строки.
  const simple = /^[\x20-\x7eА-Яа-яЁё№«»·—–…›]+$/;
  function glyphWidth(value: string, index: number) {
    const key = value.charCodeAt(index);
    if (widths[key] === undefined) {
      const [encoded, positions] = font!.encode(value[index]);
      if (encoded.length !== 1 || !/^[0-9a-f]{4}$/i.test(encoded[0])) return NaN;
      codes[key] = encoded[0];
      widths[key] = positions[0].advanceWidth * size / 1000;
    }
    return widths[key];
  }

  return {
    wrap(text: string, width: number) {
      if (/[\n\r]/.test(text)) {
        const lines: string[] = [];
        for (const paragraph of text.split(/\r\n?|\n/)) {
          if (!paragraph) { lines.push(''); continue; }
          const part = wrapParagraph(paragraph, width);
          if (!part) return;
          for (const line of part) lines.push(line);
        }
        return lines;
      }
      return wrapParagraph(text, width);
    },
    draw(value: string, x: number, y: number) {
      if (!simple.test(value)) return false;
      let hex = '';
      for (let i = 0; i < value.length; i++) {
        const code = codes[value.charCodeAt(i)];
        if (!code) return false;
        hex += code;
      }
      // В команды PDF попадают только числовые координаты и коды глифов.
      doc.page.fonts[font.id] ??= font.ref();
      doc.addContent('BT /' + font.id + ' ' + size + ' Tf 1 0 0 -1 ' + x.toFixed(2) + ' '
        + (y + baseline).toFixed(2) + ' Tm <' + hex + '> Tj ET');
      return true;
    },
  };

  function wrapParagraph(value: string, width: number) {
    if (!simple.test(value)) return;
    const lines: string[] = [];
    let start = 0;
    let space = -1;
    let used = 0;
    for (let i = 0; i < value.length; i++) {
      const advance = glyphWidth(value, i);
      if (!Number.isFinite(advance)) return;
      while (used + advance > width && i > start) {
        const end = space > start ? space + 1 : i;
        lines.push(value.slice(start, end));
        start = end;
        used = 0;
        for (let j = start; j < i; j++) used += widths[value.charCodeAt(j)];
      }
      used += advance;
      if (value[i] === ' ') space = i;
    }
    lines.push(value.slice(start));
    return lines;
  }
}
