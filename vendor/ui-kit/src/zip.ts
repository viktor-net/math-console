const encoder = new TextEncoder();

// CRC-32 (slicing-by-8). Таблица k учитывает ещё k байтов после текущего.
const crcTable = new Uint32Array(8 * 256);
for (let index = 0; index < 256; index++) {
  let crc = index;
  for (let k = 0; k < 8; k++) {
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    crcTable[k * 256 + index] = crc;
  }
}

function updateCrc(crc: number, bytes: Uint8Array) {
  let i = 0;
  const end = bytes.length - 7;
  for (; i < end; i += 8) {
    crc = crcTable[7 * 256 + ((crc ^ bytes[i]) & 255)]
      ^ crcTable[6 * 256 + (((crc >>> 8) ^ bytes[i + 1]) & 255)]
      ^ crcTable[5 * 256 + (((crc >>> 16) ^ bytes[i + 2]) & 255)]
      ^ crcTable[4 * 256 + ((crc >>> 24) ^ bytes[i + 3])]
      ^ crcTable[3 * 256 + bytes[i + 4]] ^ crcTable[2 * 256 + bytes[i + 5]]
      ^ crcTable[256 + bytes[i + 6]] ^ crcTable[bytes[i + 7]];
  }
  for (; i < bytes.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
  return crc;
}

// Блоки можно сразу передать хранилищу Blob, не склеивая весь файл в строку JS.
export function* textBlocks(lines: Iterable<string>) {
  let block = '';
  for (const line of lines) {
    block += line;
    if (block.length >= 256 * 1024) {
      yield block;
      block = '';
    }
  }
  if (block) yield block;
}

export function finishBlob(steps: Generator<void, Blob>) {
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

type ZipEntry = string | Uint8Array<ArrayBuffer> | Iterable<string>;

// Метод Store для книг OOXML и архивов с отдельными таблицами CSV.
export function* zipSteps(parts: ReadonlyMap<string, ZipEntry>, type = 'application/zip'): Generator<void, Blob> {
  const files: BlobPart[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  for (const [path, content] of parts) {
    const name = encoder.encode(path);
    const local = new DataView(new ArrayBuffer(30 + name.length));
    files.push(local.buffer);
    const blocks = typeof content === 'string' || content instanceof Uint8Array ? [content] : content;
    let crc = 0xffffffff;
    let length = 0;
    for (const block of blocks) {
      const bytes = typeof block === 'string' ? encoder.encode(block) : block;
      length += bytes.length;
      if (offset + length >= 0xffffffff) throw new Error('Размер архива превышает ограничение ZIP.');
      crc = updateCrc(crc, bytes);
      files.push(new Blob([bytes]));
      yield;
    }
    // CRC и размер известны только после записи последнего блока файла.
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // Имена файлов в UTF-8.
    local.setUint16(12, 33, true); // 1980-01-01, начало диапазона дат ZIP.
    local.setUint32(14, crc ^ 0xffffffff, true);
    local.setUint32(18, length, true);
    local.setUint32(22, length, true);
    local.setUint16(26, name.length, true);
    new Uint8Array(local.buffer).set(name, 30);

    const entry = new DataView(new ArrayBuffer(46 + name.length));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer).set(new Uint8Array(local.buffer, 4, 26), 6);
    entry.setUint32(42, offset, true);
    new Uint8Array(entry.buffer).set(name, 46);
    directory.push(new Uint8Array(entry.buffer));
    offset += local.byteLength + length;
  }
  const size = directory.reduce((sum, entry) => sum + entry.length, 0);
  if (offset + size >= 0xffffffff || parts.size >= 65535) throw new Error('Размер архива превышает ограничение ZIP.');
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, parts.size, true);
  end.setUint16(10, parts.size, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...files, ...directory, end.buffer], { type });
}

export function createZip(parts: ReadonlyMap<string, string | Uint8Array<ArrayBuffer>>, type = 'application/zip') {
  return finishBlob(zipSteps(parts, type));
}
