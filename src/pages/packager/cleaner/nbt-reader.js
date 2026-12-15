export function createNbtReader(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;
  const decoder = new TextDecoder();

  function requireBytes(length) {
    if (
      !Number.isInteger(length) ||
      length < 0 ||
      offset + length > view.byteLength
    ) {
      throw new Error("Invalid NBT data.");
    }
  }

  function readString() {
    requireBytes(2);
    const length = view.getUint16(offset);
    offset += 2;
    requireBytes(length);
    const value = decoder.decode(
      new Uint8Array(view.buffer, view.byteOffset + offset, length),
    );
    offset += length;
    return value;
  }

  function readLength() {
    requireBytes(4);
    const length = view.getInt32(offset);
    offset += 4;
    if (length < 0 || length > 16_777_216)
      throw new Error("Invalid NBT length.");
    return length;
  }

  function readTag(type, depth = 0) {
    if (depth > 256) throw new Error("NBT nesting is too deep.");

    switch (type) {
      case 1:
        requireBytes(1);
        return view.getInt8(offset++);
      case 2:
        requireBytes(2);
        {
          const value = view.getInt16(offset);
          offset += 2;
          return value;
        }
      case 3:
        requireBytes(4);
        {
          const value = view.getInt32(offset);
          offset += 4;
          return value;
        }
      case 4:
        requireBytes(8);
        {
          const value = view.getBigInt64(offset);
          offset += 8;
          return value;
        }
      case 5:
        requireBytes(4);
        {
          const value = view.getFloat32(offset);
          offset += 4;
          return value;
        }
      case 6:
        requireBytes(8);
        {
          const value = view.getFloat64(offset);
          offset += 8;
          return value;
        }
      case 7: {
        const length = readLength();
        requireBytes(length);
        const value = new Uint8Array(
          view.buffer,
          view.byteOffset + offset,
          length,
        );
        offset += length;
        return value;
      }
      case 8:
        return readString();
      case 9: {
        requireBytes(1);
        const itemType = view.getUint8(offset++);
        const length = readLength();
        const value = [];
        for (let index = 0; index < length; index += 1)
          value.push(readTag(itemType, depth + 1));
        return value;
      }
      case 10: {
        const value = {};
        while (true) {
          requireBytes(1);
          const itemType = view.getUint8(offset++);
          if (itemType === 0) return value;
          const name = readString();
          value[name] = readTag(itemType, depth + 1);
        }
      }
      case 11: {
        const length = readLength();
        requireBytes(length * 4);
        offset += length * 4;
        return null;
      }
      case 12: {
        const length = readLength();
        requireBytes(length * 8);
        offset += length * 8;
        return null;
      }
      default:
        throw new Error("Unsupported NBT tag.");
    }
  }

  requireBytes(1);
  if (view.getUint8(offset++) !== 10)
    throw new Error("NBT root is not a compound.");
  readString();
  return readTag(10);
}

export async function decompressNbt(bytes, compression) {
  if (compression === 3) return bytes;
  if (
    (compression !== 1 && compression !== 2) ||
    !globalThis.DecompressionStream
  ) {
    throw new Error("Unsupported chunk compression.");
  }

  const format = compression === 1 ? "gzip" : "deflate";
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
