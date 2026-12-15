export function readRegionFile(bytes) {
  if (bytes.length < 8192) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const records = new Map();
  const occupiedSectors = new Set();
  const sectorLimit = Math.ceil(bytes.length / 4096);
  for (let index = 0; index < 1024; index += 1) {
    const location = view.getUint32(index * 4);
    if (location === 0) continue;

    const sectorOffset = location >>> 8;
    const sectorCount = location & 0xff;
    const byteOffset = sectorOffset * 4096;
    if (
      sectorOffset < 2 ||
      sectorCount === 0 ||
      sectorOffset + sectorCount > sectorLimit ||
      byteOffset + 5 > bytes.length
    )
      return null;

    const length = view.getUint32(byteOffset);
    if (
      length < 1 ||
      length + 4 > sectorCount * 4096 ||
      byteOffset + length + 4 > bytes.length
    )
      return null;
    const compression = bytes[byteOffset + 4];
    if (compression & 0x80) return null;

    for (
      let sector = sectorOffset;
      sector < sectorOffset + sectorCount;
      sector += 1
    ) {
      if (occupiedSectors.has(sector)) return null;
      occupiedSectors.add(sector);
    }

    records.set(index, {
      index,
      sectorOffset,
      sectorCount,
      timestamp: view.getUint32(4096 + index * 4),
      compression,
      payload: bytes.slice(byteOffset + 5, byteOffset + 4 + length),
    });
  }

  return { bytes, records };
}

export function rebuildRegionFile(region, removedIndexes) {
  if (!removedIndexes.size) return region.bytes;
  const records = [...region.records.values()].filter(
    (record) => !removedIndexes.has(record.index),
  );
  if (!records.length) return null;

  const sectorCount =
    2 + records.reduce((total, record) => total + record.sectorCount, 0);
  const output = new Uint8Array(sectorCount * 4096);
  const outputView = new DataView(output.buffer);
  let nextSector = 2;

  for (const record of records) {
    outputView.setUint32(
      record.index * 4,
      (nextSector << 8) | record.sectorCount,
    );
    outputView.setUint32(4096 + record.index * 4, record.timestamp);
    output.set(
      region.bytes.subarray(
        record.sectorOffset * 4096,
        (record.sectorOffset + record.sectorCount) * 4096,
      ),
      nextSector * 4096,
    );
    nextSector += record.sectorCount;
  }

  return output;
}

export function getChunkCoordinates(path, index) {
  const match = /r\.(-?\d+)\.(-?\d+)\.mca$/i.exec(path);
  if (!match) return null;
  return {
    x: Number(match[1]) * 32 + (index % 32),
    z: Number(match[2]) * 32 + Math.floor(index / 32),
  };
}
