// build/dev/javascript/prelude.mjs
var CustomType = class {
  withFields(fields) {
    let properties = Object.keys(this).map(
      (label) => label in fields ? fields[label] : this[label]
    );
    return new this.constructor(...properties);
  }
};
var List = class {
  static fromArray(array3, tail) {
    let t = tail || new Empty();
    for (let i = array3.length - 1; i >= 0; --i) {
      t = new NonEmpty(array3[i], t);
    }
    return t;
  }
  [Symbol.iterator]() {
    return new ListIterator(this);
  }
  toArray() {
    return [...this];
  }
  // @internal
  atLeastLength(desired) {
    let current = this;
    while (desired-- > 0 && current) current = current.tail;
    return current !== void 0;
  }
  // @internal
  hasLength(desired) {
    let current = this;
    while (desired-- > 0 && current) current = current.tail;
    return desired === -1 && current instanceof Empty;
  }
  // @internal
  countLength() {
    let current = this;
    let length3 = 0;
    while (current) {
      current = current.tail;
      length3++;
    }
    return length3 - 1;
  }
};
function prepend(element4, tail) {
  return new NonEmpty(element4, tail);
}
function toList(elements, tail) {
  return List.fromArray(elements, tail);
}
var ListIterator = class {
  #current;
  constructor(current) {
    this.#current = current;
  }
  next() {
    if (this.#current instanceof Empty) {
      return { done: true };
    } else {
      let { head, tail } = this.#current;
      this.#current = tail;
      return { value: head, done: false };
    }
  }
};
var Empty = class extends List {
};
var NonEmpty = class extends List {
  constructor(head, tail) {
    super();
    this.head = head;
    this.tail = tail;
  }
};
var BitArray = class {
  /**
   * The size in bits of this bit array's data.
   *
   * @type {number}
   */
  bitSize;
  /**
   * The size in bytes of this bit array's data. If this bit array doesn't store
   * a whole number of bytes then this value is rounded up.
   *
   * @type {number}
   */
  byteSize;
  /**
   * The number of unused high bits in the first byte of this bit array's
   * buffer prior to the start of its data. The value of any unused high bits is
   * undefined.
   *
   * The bit offset will be in the range 0-7.
   *
   * @type {number}
   */
  bitOffset;
  /**
   * The raw bytes that hold this bit array's data.
   *
   * If `bitOffset` is not zero then there are unused high bits in the first
   * byte of this buffer.
   *
   * If `bitOffset + bitSize` is not a multiple of 8 then there are unused low
   * bits in the last byte of this buffer.
   *
   * @type {Uint8Array}
   */
  rawBuffer;
  /**
   * Constructs a new bit array from a `Uint8Array`, an optional size in
   * bits, and an optional bit offset.
   *
   * If no bit size is specified it is taken as `buffer.length * 8`, i.e. all
   * bytes in the buffer make up the new bit array's data.
   *
   * If no bit offset is specified it defaults to zero, i.e. there are no unused
   * high bits in the first byte of the buffer.
   *
   * @param {Uint8Array} buffer
   * @param {number} [bitSize]
   * @param {number} [bitOffset]
   */
  constructor(buffer, bitSize, bitOffset) {
    if (!(buffer instanceof Uint8Array)) {
      throw globalThis.Error(
        "BitArray can only be constructed from a Uint8Array"
      );
    }
    this.bitSize = bitSize ?? buffer.length * 8;
    this.byteSize = Math.trunc((this.bitSize + 7) / 8);
    this.bitOffset = bitOffset ?? 0;
    if (this.bitSize < 0) {
      throw globalThis.Error(`BitArray bit size is invalid: ${this.bitSize}`);
    }
    if (this.bitOffset < 0 || this.bitOffset > 7) {
      throw globalThis.Error(
        `BitArray bit offset is invalid: ${this.bitOffset}`
      );
    }
    if (buffer.length !== Math.trunc((this.bitOffset + this.bitSize + 7) / 8)) {
      throw globalThis.Error("BitArray buffer length is invalid");
    }
    this.rawBuffer = buffer;
  }
  /**
   * Returns a specific byte in this bit array. If the byte index is out of
   * range then `undefined` is returned.
   *
   * When returning the final byte of a bit array with a bit size that's not a
   * multiple of 8, the content of the unused low bits are undefined.
   *
   * @param {number} index
   * @returns {number | undefined}
   */
  byteAt(index3) {
    if (index3 < 0 || index3 >= this.byteSize) {
      return void 0;
    }
    return bitArrayByteAt(this.rawBuffer, this.bitOffset, index3);
  }
  /** @internal */
  equals(other) {
    if (this.bitSize !== other.bitSize) {
      return false;
    }
    const wholeByteCount = Math.trunc(this.bitSize / 8);
    if (this.bitOffset === 0 && other.bitOffset === 0) {
      for (let i = 0; i < wholeByteCount; i++) {
        if (this.rawBuffer[i] !== other.rawBuffer[i]) {
          return false;
        }
      }
      const trailingBitsCount = this.bitSize % 8;
      if (trailingBitsCount) {
        const unusedLowBitCount = 8 - trailingBitsCount;
        if (this.rawBuffer[wholeByteCount] >> unusedLowBitCount !== other.rawBuffer[wholeByteCount] >> unusedLowBitCount) {
          return false;
        }
      }
    } else {
      for (let i = 0; i < wholeByteCount; i++) {
        const a = bitArrayByteAt(this.rawBuffer, this.bitOffset, i);
        const b = bitArrayByteAt(other.rawBuffer, other.bitOffset, i);
        if (a !== b) {
          return false;
        }
      }
      const trailingBitsCount = this.bitSize % 8;
      if (trailingBitsCount) {
        const a = bitArrayByteAt(
          this.rawBuffer,
          this.bitOffset,
          wholeByteCount
        );
        const b = bitArrayByteAt(
          other.rawBuffer,
          other.bitOffset,
          wholeByteCount
        );
        const unusedLowBitCount = 8 - trailingBitsCount;
        if (a >> unusedLowBitCount !== b >> unusedLowBitCount) {
          return false;
        }
      }
    }
    return true;
  }
  /**
   * Returns this bit array's internal buffer.
   *
   * @deprecated Use `BitArray.byteAt()` or `BitArray.rawBuffer` instead.
   *
   * @returns {Uint8Array}
   */
  get buffer() {
    bitArrayPrintDeprecationWarning(
      "buffer",
      "Use BitArray.byteAt() or BitArray.rawBuffer instead"
    );
    if (this.bitOffset !== 0 || this.bitSize % 8 !== 0) {
      throw new globalThis.Error(
        "BitArray.buffer does not support unaligned bit arrays"
      );
    }
    return this.rawBuffer;
  }
  /**
   * Returns the length in bytes of this bit array's internal buffer.
   *
   * @deprecated Use `BitArray.bitSize` or `BitArray.byteSize` instead.
   *
   * @returns {number}
   */
  get length() {
    bitArrayPrintDeprecationWarning(
      "length",
      "Use BitArray.bitSize or BitArray.byteSize instead"
    );
    if (this.bitOffset !== 0 || this.bitSize % 8 !== 0) {
      throw new globalThis.Error(
        "BitArray.length does not support unaligned bit arrays"
      );
    }
    return this.rawBuffer.length;
  }
};
function bitArrayByteAt(buffer, bitOffset, index3) {
  if (bitOffset === 0) {
    return buffer[index3] ?? 0;
  } else {
    const a = buffer[index3] << bitOffset & 255;
    const b = buffer[index3 + 1] >> 8 - bitOffset;
    return a | b;
  }
}
var UtfCodepoint = class {
  constructor(value) {
    this.value = value;
  }
};
var isBitArrayDeprecationMessagePrinted = {};
function bitArrayPrintDeprecationWarning(name, message) {
  if (isBitArrayDeprecationMessagePrinted[name]) {
    return;
  }
  console.warn(
    `Deprecated BitArray.${name} property used in JavaScript FFI code. ${message}.`
  );
  isBitArrayDeprecationMessagePrinted[name] = true;
}
function bitArraySlice(bitArray, start4, end) {
  end ??= bitArray.bitSize;
  bitArrayValidateRange(bitArray, start4, end);
  if (start4 === end) {
    return new BitArray(new Uint8Array());
  }
  if (start4 === 0 && end === bitArray.bitSize) {
    return bitArray;
  }
  start4 += bitArray.bitOffset;
  end += bitArray.bitOffset;
  const startByteIndex = Math.trunc(start4 / 8);
  const endByteIndex = Math.trunc((end + 7) / 8);
  const byteLength = endByteIndex - startByteIndex;
  let buffer;
  if (startByteIndex === 0 && byteLength === bitArray.rawBuffer.byteLength) {
    buffer = bitArray.rawBuffer;
  } else {
    buffer = new Uint8Array(
      bitArray.rawBuffer.buffer,
      bitArray.rawBuffer.byteOffset + startByteIndex,
      byteLength
    );
  }
  return new BitArray(buffer, end - start4, start4 % 8);
}
function bitArraySliceToInt(bitArray, start4, end, isBigEndian, isSigned) {
  bitArrayValidateRange(bitArray, start4, end);
  if (start4 === end) {
    return 0;
  }
  start4 += bitArray.bitOffset;
  end += bitArray.bitOffset;
  const isStartByteAligned = start4 % 8 === 0;
  const isEndByteAligned = end % 8 === 0;
  if (isStartByteAligned && isEndByteAligned) {
    return intFromAlignedSlice(
      bitArray,
      start4 / 8,
      end / 8,
      isBigEndian,
      isSigned
    );
  }
  const size2 = end - start4;
  const startByteIndex = Math.trunc(start4 / 8);
  const endByteIndex = Math.trunc((end - 1) / 8);
  if (startByteIndex == endByteIndex) {
    const mask2 = 255 >> start4 % 8;
    const unusedLowBitCount = (8 - end % 8) % 8;
    let value = (bitArray.rawBuffer[startByteIndex] & mask2) >> unusedLowBitCount;
    if (isSigned) {
      const highBit = 2 ** (size2 - 1);
      if (value >= highBit) {
        value -= highBit * 2;
      }
    }
    return value;
  }
  if (size2 <= 53) {
    return intFromUnalignedSliceUsingNumber(
      bitArray.rawBuffer,
      start4,
      end,
      isBigEndian,
      isSigned
    );
  } else {
    return intFromUnalignedSliceUsingBigInt(
      bitArray.rawBuffer,
      start4,
      end,
      isBigEndian,
      isSigned
    );
  }
}
function intFromAlignedSlice(bitArray, start4, end, isBigEndian, isSigned) {
  const byteSize = end - start4;
  if (byteSize <= 6) {
    return intFromAlignedSliceUsingNumber(
      bitArray.rawBuffer,
      start4,
      end,
      isBigEndian,
      isSigned
    );
  } else {
    return intFromAlignedSliceUsingBigInt(
      bitArray.rawBuffer,
      start4,
      end,
      isBigEndian,
      isSigned
    );
  }
}
function intFromAlignedSliceUsingNumber(buffer, start4, end, isBigEndian, isSigned) {
  const byteSize = end - start4;
  let value = 0;
  if (isBigEndian) {
    for (let i = start4; i < end; i++) {
      value *= 256;
      value += buffer[i];
    }
  } else {
    for (let i = end - 1; i >= start4; i--) {
      value *= 256;
      value += buffer[i];
    }
  }
  if (isSigned) {
    const highBit = 2 ** (byteSize * 8 - 1);
    if (value >= highBit) {
      value -= highBit * 2;
    }
  }
  return value;
}
function intFromAlignedSliceUsingBigInt(buffer, start4, end, isBigEndian, isSigned) {
  const byteSize = end - start4;
  let value = 0n;
  if (isBigEndian) {
    for (let i = start4; i < end; i++) {
      value *= 256n;
      value += BigInt(buffer[i]);
    }
  } else {
    for (let i = end - 1; i >= start4; i--) {
      value *= 256n;
      value += BigInt(buffer[i]);
    }
  }
  if (isSigned) {
    const highBit = 1n << BigInt(byteSize * 8 - 1);
    if (value >= highBit) {
      value -= highBit * 2n;
    }
  }
  return Number(value);
}
function intFromUnalignedSliceUsingNumber(buffer, start4, end, isBigEndian, isSigned) {
  const isStartByteAligned = start4 % 8 === 0;
  let size2 = end - start4;
  let byteIndex = Math.trunc(start4 / 8);
  let value = 0;
  if (isBigEndian) {
    if (!isStartByteAligned) {
      const leadingBitsCount = 8 - start4 % 8;
      value = buffer[byteIndex++] & (1 << leadingBitsCount) - 1;
      size2 -= leadingBitsCount;
    }
    while (size2 >= 8) {
      value *= 256;
      value += buffer[byteIndex++];
      size2 -= 8;
    }
    if (size2 > 0) {
      value *= 2 ** size2;
      value += buffer[byteIndex] >> 8 - size2;
    }
  } else {
    if (isStartByteAligned) {
      let size3 = end - start4;
      let scale = 1;
      while (size3 >= 8) {
        value += buffer[byteIndex++] * scale;
        scale *= 256;
        size3 -= 8;
      }
      value += (buffer[byteIndex] >> 8 - size3) * scale;
    } else {
      const highBitsCount = start4 % 8;
      const lowBitsCount = 8 - highBitsCount;
      let size3 = end - start4;
      let scale = 1;
      while (size3 >= 8) {
        const byte = buffer[byteIndex] << highBitsCount | buffer[byteIndex + 1] >> lowBitsCount;
        value += (byte & 255) * scale;
        scale *= 256;
        size3 -= 8;
        byteIndex++;
      }
      if (size3 > 0) {
        const lowBitsUsed = size3 - Math.max(0, size3 - lowBitsCount);
        let trailingByte = (buffer[byteIndex] & (1 << lowBitsCount) - 1) >> lowBitsCount - lowBitsUsed;
        size3 -= lowBitsUsed;
        if (size3 > 0) {
          trailingByte *= 2 ** size3;
          trailingByte += buffer[byteIndex + 1] >> 8 - size3;
        }
        value += trailingByte * scale;
      }
    }
  }
  if (isSigned) {
    const highBit = 2 ** (end - start4 - 1);
    if (value >= highBit) {
      value -= highBit * 2;
    }
  }
  return value;
}
function intFromUnalignedSliceUsingBigInt(buffer, start4, end, isBigEndian, isSigned) {
  const isStartByteAligned = start4 % 8 === 0;
  let size2 = end - start4;
  let byteIndex = Math.trunc(start4 / 8);
  let value = 0n;
  if (isBigEndian) {
    if (!isStartByteAligned) {
      const leadingBitsCount = 8 - start4 % 8;
      value = BigInt(buffer[byteIndex++] & (1 << leadingBitsCount) - 1);
      size2 -= leadingBitsCount;
    }
    while (size2 >= 8) {
      value *= 256n;
      value += BigInt(buffer[byteIndex++]);
      size2 -= 8;
    }
    if (size2 > 0) {
      value <<= BigInt(size2);
      value += BigInt(buffer[byteIndex] >> 8 - size2);
    }
  } else {
    if (isStartByteAligned) {
      let size3 = end - start4;
      let shift = 0n;
      while (size3 >= 8) {
        value += BigInt(buffer[byteIndex++]) << shift;
        shift += 8n;
        size3 -= 8;
      }
      value += BigInt(buffer[byteIndex] >> 8 - size3) << shift;
    } else {
      const highBitsCount = start4 % 8;
      const lowBitsCount = 8 - highBitsCount;
      let size3 = end - start4;
      let shift = 0n;
      while (size3 >= 8) {
        const byte = buffer[byteIndex] << highBitsCount | buffer[byteIndex + 1] >> lowBitsCount;
        value += BigInt(byte & 255) << shift;
        shift += 8n;
        size3 -= 8;
        byteIndex++;
      }
      if (size3 > 0) {
        const lowBitsUsed = size3 - Math.max(0, size3 - lowBitsCount);
        let trailingByte = (buffer[byteIndex] & (1 << lowBitsCount) - 1) >> lowBitsCount - lowBitsUsed;
        size3 -= lowBitsUsed;
        if (size3 > 0) {
          trailingByte <<= size3;
          trailingByte += buffer[byteIndex + 1] >> 8 - size3;
        }
        value += BigInt(trailingByte) << shift;
      }
    }
  }
  if (isSigned) {
    const highBit = 2n ** BigInt(end - start4 - 1);
    if (value >= highBit) {
      value -= highBit * 2n;
    }
  }
  return Number(value);
}
function bitArrayValidateRange(bitArray, start4, end) {
  if (start4 < 0 || start4 > bitArray.bitSize || end < start4 || end > bitArray.bitSize) {
    const msg = `Invalid bit array slice: start = ${start4}, end = ${end}, bit size = ${bitArray.bitSize}`;
    throw new globalThis.Error(msg);
  }
}
var Result = class _Result extends CustomType {
  // @internal
  static isResult(data) {
    return data instanceof _Result;
  }
};
var Ok = class extends Result {
  constructor(value) {
    super();
    this[0] = value;
  }
  // @internal
  isOk() {
    return true;
  }
};
var Error = class extends Result {
  constructor(detail) {
    super();
    this[0] = detail;
  }
  // @internal
  isOk() {
    return false;
  }
};
function isEqual(x, y) {
  let values2 = [x, y];
  while (values2.length) {
    let a = values2.pop();
    let b = values2.pop();
    if (a === b) continue;
    if (!isObject(a) || !isObject(b)) return false;
    let unequal = !structurallyCompatibleObjects(a, b) || unequalDates(a, b) || unequalBuffers(a, b) || unequalArrays(a, b) || unequalMaps(a, b) || unequalSets(a, b) || unequalRegExps(a, b);
    if (unequal) return false;
    const proto = Object.getPrototypeOf(a);
    if (proto !== null && typeof proto.equals === "function") {
      try {
        if (a.equals(b)) continue;
        else return false;
      } catch {
      }
    }
    let [keys2, get2] = getters(a);
    for (let k of keys2(a)) {
      values2.push(get2(a, k), get2(b, k));
    }
  }
  return true;
}
function getters(object4) {
  if (object4 instanceof Map) {
    return [(x) => x.keys(), (x, y) => x.get(y)];
  } else {
    let extra = object4 instanceof globalThis.Error ? ["message"] : [];
    return [(x) => [...extra, ...Object.keys(x)], (x, y) => x[y]];
  }
}
function unequalDates(a, b) {
  return a instanceof Date && (a > b || a < b);
}
function unequalBuffers(a, b) {
  return !(a instanceof BitArray) && a.buffer instanceof ArrayBuffer && a.BYTES_PER_ELEMENT && !(a.byteLength === b.byteLength && a.every((n, i) => n === b[i]));
}
function unequalArrays(a, b) {
  return Array.isArray(a) && a.length !== b.length;
}
function unequalMaps(a, b) {
  return a instanceof Map && a.size !== b.size;
}
function unequalSets(a, b) {
  return a instanceof Set && (a.size != b.size || [...a].some((e) => !b.has(e)));
}
function unequalRegExps(a, b) {
  return a instanceof RegExp && (a.source !== b.source || a.flags !== b.flags);
}
function isObject(a) {
  return typeof a === "object" && a !== null;
}
function structurallyCompatibleObjects(a, b) {
  if (typeof a !== "object" && typeof b !== "object" && (!a || !b))
    return false;
  let nonstructural = [Promise, WeakSet, WeakMap, Function];
  if (nonstructural.some((c) => a instanceof c)) return false;
  return a.constructor === b.constructor;
}
function makeError(variant, file, module, line, fn, message, extra) {
  let error = new globalThis.Error(message);
  error.gleam_error = variant;
  error.file = file;
  error.module = module;
  error.line = line;
  error.function = fn;
  error.fn = fn;
  for (let k in extra) error[k] = extra[k];
  return error;
}

// build/dev/javascript/gleam_stdlib/dict.mjs
var referenceMap = /* @__PURE__ */ new WeakMap();
var tempDataView = /* @__PURE__ */ new DataView(
  /* @__PURE__ */ new ArrayBuffer(8)
);
var referenceUID = 0;
function hashByReference(o) {
  const known = referenceMap.get(o);
  if (known !== void 0) {
    return known;
  }
  const hash2 = referenceUID++;
  if (referenceUID === 2147483647) {
    referenceUID = 0;
  }
  referenceMap.set(o, hash2);
  return hash2;
}
function hashMerge(a, b) {
  return a ^ b + 2654435769 + (a << 6) + (a >> 2) | 0;
}
function hashString(s) {
  let hash2 = 0;
  const len = s.length;
  for (let i = 0; i < len; i++) {
    hash2 = Math.imul(31, hash2) + s.charCodeAt(i) | 0;
  }
  return hash2;
}
function hashNumber(n) {
  tempDataView.setFloat64(0, n);
  const i = tempDataView.getInt32(0);
  const j = tempDataView.getInt32(4);
  return Math.imul(73244475, i >> 16 ^ i) ^ j;
}
function hashBigInt(n) {
  return hashString(n.toString());
}
function hashObject(o) {
  const proto = Object.getPrototypeOf(o);
  if (proto !== null && typeof proto.hashCode === "function") {
    try {
      const code2 = o.hashCode(o);
      if (typeof code2 === "number") {
        return code2;
      }
    } catch {
    }
  }
  if (o instanceof Promise || o instanceof WeakSet || o instanceof WeakMap) {
    return hashByReference(o);
  }
  if (o instanceof Date) {
    return hashNumber(o.getTime());
  }
  let h = 0;
  if (o instanceof ArrayBuffer) {
    o = new Uint8Array(o);
  }
  if (Array.isArray(o) || o instanceof Uint8Array) {
    for (let i = 0; i < o.length; i++) {
      h = Math.imul(31, h) + getHash(o[i]) | 0;
    }
  } else if (o instanceof Set) {
    o.forEach((v) => {
      h = h + getHash(v) | 0;
    });
  } else if (o instanceof Map) {
    o.forEach((v, k) => {
      h = h + hashMerge(getHash(v), getHash(k)) | 0;
    });
  } else {
    const keys2 = Object.keys(o);
    for (let i = 0; i < keys2.length; i++) {
      const k = keys2[i];
      const v = o[k];
      h = h + hashMerge(getHash(v), hashString(k)) | 0;
    }
  }
  return h;
}
function getHash(u) {
  if (u === null) return 1108378658;
  if (u === void 0) return 1108378659;
  if (u === true) return 1108378657;
  if (u === false) return 1108378656;
  switch (typeof u) {
    case "number":
      return hashNumber(u);
    case "string":
      return hashString(u);
    case "bigint":
      return hashBigInt(u);
    case "object":
      return hashObject(u);
    case "symbol":
      return hashByReference(u);
    case "function":
      return hashByReference(u);
    default:
      return 0;
  }
}
var SHIFT = 5;
var BUCKET_SIZE = Math.pow(2, SHIFT);
var MASK = BUCKET_SIZE - 1;
var MAX_INDEX_NODE = BUCKET_SIZE / 2;
var MIN_ARRAY_NODE = BUCKET_SIZE / 4;
var ENTRY = 0;
var ARRAY_NODE = 1;
var INDEX_NODE = 2;
var COLLISION_NODE = 3;
var EMPTY = {
  type: INDEX_NODE,
  bitmap: 0,
  array: []
};
function mask(hash2, shift) {
  return hash2 >>> shift & MASK;
}
function bitpos(hash2, shift) {
  return 1 << mask(hash2, shift);
}
function bitcount(x) {
  x -= x >> 1 & 1431655765;
  x = (x & 858993459) + (x >> 2 & 858993459);
  x = x + (x >> 4) & 252645135;
  x += x >> 8;
  x += x >> 16;
  return x & 127;
}
function index(bitmap, bit) {
  return bitcount(bitmap & bit - 1);
}
function cloneAndSet(arr, at, val) {
  const len = arr.length;
  const out = new Array(len);
  for (let i = 0; i < len; ++i) {
    out[i] = arr[i];
  }
  out[at] = val;
  return out;
}
function spliceIn(arr, at, val) {
  const len = arr.length;
  const out = new Array(len + 1);
  let i = 0;
  let g = 0;
  while (i < at) {
    out[g++] = arr[i++];
  }
  out[g++] = val;
  while (i < len) {
    out[g++] = arr[i++];
  }
  return out;
}
function spliceOut(arr, at) {
  const len = arr.length;
  const out = new Array(len - 1);
  let i = 0;
  let g = 0;
  while (i < at) {
    out[g++] = arr[i++];
  }
  ++i;
  while (i < len) {
    out[g++] = arr[i++];
  }
  return out;
}
function createNode(shift, key1, val1, key2hash, key2, val2) {
  const key1hash = getHash(key1);
  if (key1hash === key2hash) {
    return {
      type: COLLISION_NODE,
      hash: key1hash,
      array: [
        { type: ENTRY, k: key1, v: val1 },
        { type: ENTRY, k: key2, v: val2 }
      ]
    };
  }
  const addedLeaf = { val: false };
  return assoc(
    assocIndex(EMPTY, shift, key1hash, key1, val1, addedLeaf),
    shift,
    key2hash,
    key2,
    val2,
    addedLeaf
  );
}
function assoc(root3, shift, hash2, key, val, addedLeaf) {
  switch (root3.type) {
    case ARRAY_NODE:
      return assocArray(root3, shift, hash2, key, val, addedLeaf);
    case INDEX_NODE:
      return assocIndex(root3, shift, hash2, key, val, addedLeaf);
    case COLLISION_NODE:
      return assocCollision(root3, shift, hash2, key, val, addedLeaf);
  }
}
function assocArray(root3, shift, hash2, key, val, addedLeaf) {
  const idx = mask(hash2, shift);
  const node = root3.array[idx];
  if (node === void 0) {
    addedLeaf.val = true;
    return {
      type: ARRAY_NODE,
      size: root3.size + 1,
      array: cloneAndSet(root3.array, idx, { type: ENTRY, k: key, v: val })
    };
  }
  if (node.type === ENTRY) {
    if (isEqual(key, node.k)) {
      if (val === node.v) {
        return root3;
      }
      return {
        type: ARRAY_NODE,
        size: root3.size,
        array: cloneAndSet(root3.array, idx, {
          type: ENTRY,
          k: key,
          v: val
        })
      };
    }
    addedLeaf.val = true;
    return {
      type: ARRAY_NODE,
      size: root3.size,
      array: cloneAndSet(
        root3.array,
        idx,
        createNode(shift + SHIFT, node.k, node.v, hash2, key, val)
      )
    };
  }
  const n = assoc(node, shift + SHIFT, hash2, key, val, addedLeaf);
  if (n === node) {
    return root3;
  }
  return {
    type: ARRAY_NODE,
    size: root3.size,
    array: cloneAndSet(root3.array, idx, n)
  };
}
function assocIndex(root3, shift, hash2, key, val, addedLeaf) {
  const bit = bitpos(hash2, shift);
  const idx = index(root3.bitmap, bit);
  if ((root3.bitmap & bit) !== 0) {
    const node = root3.array[idx];
    if (node.type !== ENTRY) {
      const n = assoc(node, shift + SHIFT, hash2, key, val, addedLeaf);
      if (n === node) {
        return root3;
      }
      return {
        type: INDEX_NODE,
        bitmap: root3.bitmap,
        array: cloneAndSet(root3.array, idx, n)
      };
    }
    const nodeKey = node.k;
    if (isEqual(key, nodeKey)) {
      if (val === node.v) {
        return root3;
      }
      return {
        type: INDEX_NODE,
        bitmap: root3.bitmap,
        array: cloneAndSet(root3.array, idx, {
          type: ENTRY,
          k: key,
          v: val
        })
      };
    }
    addedLeaf.val = true;
    return {
      type: INDEX_NODE,
      bitmap: root3.bitmap,
      array: cloneAndSet(
        root3.array,
        idx,
        createNode(shift + SHIFT, nodeKey, node.v, hash2, key, val)
      )
    };
  } else {
    const n = root3.array.length;
    if (n >= MAX_INDEX_NODE) {
      const nodes = new Array(32);
      const jdx = mask(hash2, shift);
      nodes[jdx] = assocIndex(EMPTY, shift + SHIFT, hash2, key, val, addedLeaf);
      let j = 0;
      let bitmap = root3.bitmap;
      for (let i = 0; i < 32; i++) {
        if ((bitmap & 1) !== 0) {
          const node = root3.array[j++];
          nodes[i] = node;
        }
        bitmap = bitmap >>> 1;
      }
      return {
        type: ARRAY_NODE,
        size: n + 1,
        array: nodes
      };
    } else {
      const newArray = spliceIn(root3.array, idx, {
        type: ENTRY,
        k: key,
        v: val
      });
      addedLeaf.val = true;
      return {
        type: INDEX_NODE,
        bitmap: root3.bitmap | bit,
        array: newArray
      };
    }
  }
}
function assocCollision(root3, shift, hash2, key, val, addedLeaf) {
  if (hash2 === root3.hash) {
    const idx = collisionIndexOf(root3, key);
    if (idx !== -1) {
      const entry = root3.array[idx];
      if (entry.v === val) {
        return root3;
      }
      return {
        type: COLLISION_NODE,
        hash: hash2,
        array: cloneAndSet(root3.array, idx, { type: ENTRY, k: key, v: val })
      };
    }
    const size2 = root3.array.length;
    addedLeaf.val = true;
    return {
      type: COLLISION_NODE,
      hash: hash2,
      array: cloneAndSet(root3.array, size2, { type: ENTRY, k: key, v: val })
    };
  }
  return assoc(
    {
      type: INDEX_NODE,
      bitmap: bitpos(root3.hash, shift),
      array: [root3]
    },
    shift,
    hash2,
    key,
    val,
    addedLeaf
  );
}
function collisionIndexOf(root3, key) {
  const size2 = root3.array.length;
  for (let i = 0; i < size2; i++) {
    if (isEqual(key, root3.array[i].k)) {
      return i;
    }
  }
  return -1;
}
function find(root3, shift, hash2, key) {
  switch (root3.type) {
    case ARRAY_NODE:
      return findArray(root3, shift, hash2, key);
    case INDEX_NODE:
      return findIndex(root3, shift, hash2, key);
    case COLLISION_NODE:
      return findCollision(root3, key);
  }
}
function findArray(root3, shift, hash2, key) {
  const idx = mask(hash2, shift);
  const node = root3.array[idx];
  if (node === void 0) {
    return void 0;
  }
  if (node.type !== ENTRY) {
    return find(node, shift + SHIFT, hash2, key);
  }
  if (isEqual(key, node.k)) {
    return node;
  }
  return void 0;
}
function findIndex(root3, shift, hash2, key) {
  const bit = bitpos(hash2, shift);
  if ((root3.bitmap & bit) === 0) {
    return void 0;
  }
  const idx = index(root3.bitmap, bit);
  const node = root3.array[idx];
  if (node.type !== ENTRY) {
    return find(node, shift + SHIFT, hash2, key);
  }
  if (isEqual(key, node.k)) {
    return node;
  }
  return void 0;
}
function findCollision(root3, key) {
  const idx = collisionIndexOf(root3, key);
  if (idx < 0) {
    return void 0;
  }
  return root3.array[idx];
}
function without(root3, shift, hash2, key) {
  switch (root3.type) {
    case ARRAY_NODE:
      return withoutArray(root3, shift, hash2, key);
    case INDEX_NODE:
      return withoutIndex(root3, shift, hash2, key);
    case COLLISION_NODE:
      return withoutCollision(root3, key);
  }
}
function withoutArray(root3, shift, hash2, key) {
  const idx = mask(hash2, shift);
  const node = root3.array[idx];
  if (node === void 0) {
    return root3;
  }
  let n = void 0;
  if (node.type === ENTRY) {
    if (!isEqual(node.k, key)) {
      return root3;
    }
  } else {
    n = without(node, shift + SHIFT, hash2, key);
    if (n === node) {
      return root3;
    }
  }
  if (n === void 0) {
    if (root3.size <= MIN_ARRAY_NODE) {
      const arr = root3.array;
      const out = new Array(root3.size - 1);
      let i = 0;
      let j = 0;
      let bitmap = 0;
      while (i < idx) {
        const nv = arr[i];
        if (nv !== void 0) {
          out[j] = nv;
          bitmap |= 1 << i;
          ++j;
        }
        ++i;
      }
      ++i;
      while (i < arr.length) {
        const nv = arr[i];
        if (nv !== void 0) {
          out[j] = nv;
          bitmap |= 1 << i;
          ++j;
        }
        ++i;
      }
      return {
        type: INDEX_NODE,
        bitmap,
        array: out
      };
    }
    return {
      type: ARRAY_NODE,
      size: root3.size - 1,
      array: cloneAndSet(root3.array, idx, n)
    };
  }
  return {
    type: ARRAY_NODE,
    size: root3.size,
    array: cloneAndSet(root3.array, idx, n)
  };
}
function withoutIndex(root3, shift, hash2, key) {
  const bit = bitpos(hash2, shift);
  if ((root3.bitmap & bit) === 0) {
    return root3;
  }
  const idx = index(root3.bitmap, bit);
  const node = root3.array[idx];
  if (node.type !== ENTRY) {
    const n = without(node, shift + SHIFT, hash2, key);
    if (n === node) {
      return root3;
    }
    if (n !== void 0) {
      return {
        type: INDEX_NODE,
        bitmap: root3.bitmap,
        array: cloneAndSet(root3.array, idx, n)
      };
    }
    if (root3.bitmap === bit) {
      return void 0;
    }
    return {
      type: INDEX_NODE,
      bitmap: root3.bitmap ^ bit,
      array: spliceOut(root3.array, idx)
    };
  }
  if (isEqual(key, node.k)) {
    if (root3.bitmap === bit) {
      return void 0;
    }
    return {
      type: INDEX_NODE,
      bitmap: root3.bitmap ^ bit,
      array: spliceOut(root3.array, idx)
    };
  }
  return root3;
}
function withoutCollision(root3, key) {
  const idx = collisionIndexOf(root3, key);
  if (idx < 0) {
    return root3;
  }
  if (root3.array.length === 1) {
    return void 0;
  }
  return {
    type: COLLISION_NODE,
    hash: root3.hash,
    array: spliceOut(root3.array, idx)
  };
}
function forEach(root3, fn) {
  if (root3 === void 0) {
    return;
  }
  const items = root3.array;
  const size2 = items.length;
  for (let i = 0; i < size2; i++) {
    const item = items[i];
    if (item === void 0) {
      continue;
    }
    if (item.type === ENTRY) {
      fn(item.v, item.k);
      continue;
    }
    forEach(item, fn);
  }
}
var Dict = class _Dict {
  /**
   * @template V
   * @param {Record<string,V>} o
   * @returns {Dict<string,V>}
   */
  static fromObject(o) {
    const keys2 = Object.keys(o);
    let m = _Dict.new();
    for (let i = 0; i < keys2.length; i++) {
      const k = keys2[i];
      m = m.set(k, o[k]);
    }
    return m;
  }
  /**
   * @template K,V
   * @param {Map<K,V>} o
   * @returns {Dict<K,V>}
   */
  static fromMap(o) {
    let m = _Dict.new();
    o.forEach((v, k) => {
      m = m.set(k, v);
    });
    return m;
  }
  static new() {
    return new _Dict(void 0, 0);
  }
  /**
   * @param {undefined | Node<K,V>} root
   * @param {number} size
   */
  constructor(root3, size2) {
    this.root = root3;
    this.size = size2;
  }
  /**
   * @template NotFound
   * @param {K} key
   * @param {NotFound} notFound
   * @returns {NotFound | V}
   */
  get(key, notFound) {
    if (this.root === void 0) {
      return notFound;
    }
    const found = find(this.root, 0, getHash(key), key);
    if (found === void 0) {
      return notFound;
    }
    return found.v;
  }
  /**
   * @param {K} key
   * @param {V} val
   * @returns {Dict<K,V>}
   */
  set(key, val) {
    const addedLeaf = { val: false };
    const root3 = this.root === void 0 ? EMPTY : this.root;
    const newRoot = assoc(root3, 0, getHash(key), key, val, addedLeaf);
    if (newRoot === this.root) {
      return this;
    }
    return new _Dict(newRoot, addedLeaf.val ? this.size + 1 : this.size);
  }
  /**
   * @param {K} key
   * @returns {Dict<K,V>}
   */
  delete(key) {
    if (this.root === void 0) {
      return this;
    }
    const newRoot = without(this.root, 0, getHash(key), key);
    if (newRoot === this.root) {
      return this;
    }
    if (newRoot === void 0) {
      return _Dict.new();
    }
    return new _Dict(newRoot, this.size - 1);
  }
  /**
   * @param {K} key
   * @returns {boolean}
   */
  has(key) {
    if (this.root === void 0) {
      return false;
    }
    return find(this.root, 0, getHash(key), key) !== void 0;
  }
  /**
   * @returns {[K,V][]}
   */
  entries() {
    if (this.root === void 0) {
      return [];
    }
    const result = [];
    this.forEach((v, k) => result.push([k, v]));
    return result;
  }
  /**
   *
   * @param {(val:V,key:K)=>void} fn
   */
  forEach(fn) {
    forEach(this.root, fn);
  }
  hashCode() {
    let h = 0;
    this.forEach((v, k) => {
      h = h + hashMerge(getHash(v), getHash(k)) | 0;
    });
    return h;
  }
  /**
   * @param {unknown} o
   * @returns {boolean}
   */
  equals(o) {
    if (!(o instanceof _Dict) || this.size !== o.size) {
      return false;
    }
    try {
      this.forEach((v, k) => {
        if (!isEqual(o.get(k, !v), v)) {
          throw unequalDictSymbol;
        }
      });
      return true;
    } catch (e) {
      if (e === unequalDictSymbol) {
        return false;
      }
      throw e;
    }
  }
};
var unequalDictSymbol = /* @__PURE__ */ Symbol();

// build/dev/javascript/gleam_stdlib/gleam/bool.mjs
function guard(requirement, consequence, alternative) {
  if (requirement) {
    return consequence;
  } else {
    return alternative();
  }
}

// build/dev/javascript/gleam_stdlib/gleam/option.mjs
var None = class extends CustomType {
};

// build/dev/javascript/gleam_stdlib/gleam/order.mjs
var Lt = class extends CustomType {
};
var Eq = class extends CustomType {
};
var Gt = class extends CustomType {
};

// build/dev/javascript/gleam_stdlib/gleam/list.mjs
var Ascending = class extends CustomType {
};
var Descending = class extends CustomType {
};
function length_loop(loop$list, loop$count) {
  while (true) {
    let list4 = loop$list;
    let count = loop$count;
    if (list4 instanceof Empty) {
      return count;
    } else {
      let list$1 = list4.tail;
      loop$list = list$1;
      loop$count = count + 1;
    }
  }
}
function length(list4) {
  return length_loop(list4, 0);
}
function reverse_and_prepend(loop$prefix, loop$suffix) {
  while (true) {
    let prefix = loop$prefix;
    let suffix = loop$suffix;
    if (prefix instanceof Empty) {
      return suffix;
    } else {
      let first$1 = prefix.head;
      let rest$1 = prefix.tail;
      loop$prefix = rest$1;
      loop$suffix = prepend(first$1, suffix);
    }
  }
}
function reverse(list4) {
  return reverse_and_prepend(list4, toList([]));
}
function is_empty2(list4) {
  return isEqual(list4, toList([]));
}
function map_loop(loop$list, loop$fun, loop$acc) {
  while (true) {
    let list4 = loop$list;
    let fun = loop$fun;
    let acc = loop$acc;
    if (list4 instanceof Empty) {
      return reverse(acc);
    } else {
      let first$1 = list4.head;
      let rest$1 = list4.tail;
      loop$list = rest$1;
      loop$fun = fun;
      loop$acc = prepend(fun(first$1), acc);
    }
  }
}
function map(list4, fun) {
  return map_loop(list4, fun, toList([]));
}
function try_map_loop(loop$list, loop$fun, loop$acc) {
  while (true) {
    let list4 = loop$list;
    let fun = loop$fun;
    let acc = loop$acc;
    if (list4 instanceof Empty) {
      return new Ok(reverse(acc));
    } else {
      let first$1 = list4.head;
      let rest$1 = list4.tail;
      let $ = fun(first$1);
      if ($ instanceof Ok) {
        let first$2 = $[0];
        loop$list = rest$1;
        loop$fun = fun;
        loop$acc = prepend(first$2, acc);
      } else {
        let error = $[0];
        return new Error(error);
      }
    }
  }
}
function try_map(list4, fun) {
  return try_map_loop(list4, fun, toList([]));
}
function take_loop(loop$list, loop$n, loop$acc) {
  while (true) {
    let list4 = loop$list;
    let n = loop$n;
    let acc = loop$acc;
    let $ = n <= 0;
    if ($) {
      return reverse(acc);
    } else {
      if (list4 instanceof Empty) {
        return reverse(acc);
      } else {
        let first$1 = list4.head;
        let rest$1 = list4.tail;
        loop$list = rest$1;
        loop$n = n - 1;
        loop$acc = prepend(first$1, acc);
      }
    }
  }
}
function take(list4, n) {
  return take_loop(list4, n, toList([]));
}
function append_loop(loop$first, loop$second) {
  while (true) {
    let first3 = loop$first;
    let second2 = loop$second;
    if (first3 instanceof Empty) {
      return second2;
    } else {
      let first$1 = first3.head;
      let rest$1 = first3.tail;
      loop$first = rest$1;
      loop$second = prepend(first$1, second2);
    }
  }
}
function append(first3, second2) {
  return append_loop(reverse(first3), second2);
}
function prepend2(list4, item) {
  return prepend(item, list4);
}
function flatten_loop(loop$lists, loop$acc) {
  while (true) {
    let lists = loop$lists;
    let acc = loop$acc;
    if (lists instanceof Empty) {
      return reverse(acc);
    } else {
      let list4 = lists.head;
      let further_lists = lists.tail;
      loop$lists = further_lists;
      loop$acc = reverse_and_prepend(list4, acc);
    }
  }
}
function flatten(lists) {
  return flatten_loop(lists, toList([]));
}
function fold(loop$list, loop$initial, loop$fun) {
  while (true) {
    let list4 = loop$list;
    let initial = loop$initial;
    let fun = loop$fun;
    if (list4 instanceof Empty) {
      return initial;
    } else {
      let first$1 = list4.head;
      let rest$1 = list4.tail;
      loop$list = rest$1;
      loop$initial = fun(initial, first$1);
      loop$fun = fun;
    }
  }
}
function try_fold(loop$list, loop$initial, loop$fun) {
  while (true) {
    let list4 = loop$list;
    let initial = loop$initial;
    let fun = loop$fun;
    if (list4 instanceof Empty) {
      return new Ok(initial);
    } else {
      let first$1 = list4.head;
      let rest$1 = list4.tail;
      let $ = fun(initial, first$1);
      if ($ instanceof Ok) {
        let result = $[0];
        loop$list = rest$1;
        loop$initial = result;
        loop$fun = fun;
      } else {
        let error = $;
        return error;
      }
    }
  }
}
function find_map(loop$list, loop$fun) {
  while (true) {
    let list4 = loop$list;
    let fun = loop$fun;
    if (list4 instanceof Empty) {
      return new Error(void 0);
    } else {
      let first$1 = list4.head;
      let rest$1 = list4.tail;
      let $ = fun(first$1);
      if ($ instanceof Ok) {
        let first$2 = $[0];
        return new Ok(first$2);
      } else {
        loop$list = rest$1;
        loop$fun = fun;
      }
    }
  }
}
function zip_loop(loop$one, loop$other, loop$acc) {
  while (true) {
    let one = loop$one;
    let other = loop$other;
    let acc = loop$acc;
    if (other instanceof Empty) {
      return reverse(acc);
    } else if (one instanceof Empty) {
      return reverse(acc);
    } else {
      let first_other = other.head;
      let rest_other = other.tail;
      let first_one = one.head;
      let rest_one = one.tail;
      loop$one = rest_one;
      loop$other = rest_other;
      loop$acc = prepend([first_one, first_other], acc);
    }
  }
}
function zip(list4, other) {
  return zip_loop(list4, other, toList([]));
}
function intersperse_loop(loop$list, loop$separator, loop$acc) {
  while (true) {
    let list4 = loop$list;
    let separator = loop$separator;
    let acc = loop$acc;
    if (list4 instanceof Empty) {
      return reverse(acc);
    } else {
      let first$1 = list4.head;
      let rest$1 = list4.tail;
      loop$list = rest$1;
      loop$separator = separator;
      loop$acc = prepend(first$1, prepend(separator, acc));
    }
  }
}
function intersperse(list4, elem) {
  if (list4 instanceof Empty) {
    return list4;
  } else {
    let $ = list4.tail;
    if ($ instanceof Empty) {
      return list4;
    } else {
      let first$1 = list4.head;
      let rest$1 = $;
      return intersperse_loop(rest$1, elem, toList([first$1]));
    }
  }
}
function sequences(loop$list, loop$compare, loop$growing, loop$direction, loop$prev, loop$acc) {
  while (true) {
    let list4 = loop$list;
    let compare4 = loop$compare;
    let growing = loop$growing;
    let direction = loop$direction;
    let prev = loop$prev;
    let acc = loop$acc;
    let growing$1 = prepend(prev, growing);
    if (list4 instanceof Empty) {
      if (direction instanceof Ascending) {
        return prepend(reverse(growing$1), acc);
      } else {
        return prepend(growing$1, acc);
      }
    } else {
      let new$1 = list4.head;
      let rest$1 = list4.tail;
      let $ = compare4(prev, new$1);
      if (direction instanceof Ascending) {
        if ($ instanceof Lt) {
          loop$list = rest$1;
          loop$compare = compare4;
          loop$growing = growing$1;
          loop$direction = direction;
          loop$prev = new$1;
          loop$acc = acc;
        } else if ($ instanceof Eq) {
          loop$list = rest$1;
          loop$compare = compare4;
          loop$growing = growing$1;
          loop$direction = direction;
          loop$prev = new$1;
          loop$acc = acc;
        } else {
          let _block;
          if (direction instanceof Ascending) {
            _block = prepend(reverse(growing$1), acc);
          } else {
            _block = prepend(growing$1, acc);
          }
          let acc$1 = _block;
          if (rest$1 instanceof Empty) {
            return prepend(toList([new$1]), acc$1);
          } else {
            let next = rest$1.head;
            let rest$2 = rest$1.tail;
            let _block$1;
            let $1 = compare4(new$1, next);
            if ($1 instanceof Lt) {
              _block$1 = new Ascending();
            } else if ($1 instanceof Eq) {
              _block$1 = new Ascending();
            } else {
              _block$1 = new Descending();
            }
            let direction$1 = _block$1;
            loop$list = rest$2;
            loop$compare = compare4;
            loop$growing = toList([new$1]);
            loop$direction = direction$1;
            loop$prev = next;
            loop$acc = acc$1;
          }
        }
      } else if ($ instanceof Lt) {
        let _block;
        if (direction instanceof Ascending) {
          _block = prepend(reverse(growing$1), acc);
        } else {
          _block = prepend(growing$1, acc);
        }
        let acc$1 = _block;
        if (rest$1 instanceof Empty) {
          return prepend(toList([new$1]), acc$1);
        } else {
          let next = rest$1.head;
          let rest$2 = rest$1.tail;
          let _block$1;
          let $1 = compare4(new$1, next);
          if ($1 instanceof Lt) {
            _block$1 = new Ascending();
          } else if ($1 instanceof Eq) {
            _block$1 = new Ascending();
          } else {
            _block$1 = new Descending();
          }
          let direction$1 = _block$1;
          loop$list = rest$2;
          loop$compare = compare4;
          loop$growing = toList([new$1]);
          loop$direction = direction$1;
          loop$prev = next;
          loop$acc = acc$1;
        }
      } else if ($ instanceof Eq) {
        let _block;
        if (direction instanceof Ascending) {
          _block = prepend(reverse(growing$1), acc);
        } else {
          _block = prepend(growing$1, acc);
        }
        let acc$1 = _block;
        if (rest$1 instanceof Empty) {
          return prepend(toList([new$1]), acc$1);
        } else {
          let next = rest$1.head;
          let rest$2 = rest$1.tail;
          let _block$1;
          let $1 = compare4(new$1, next);
          if ($1 instanceof Lt) {
            _block$1 = new Ascending();
          } else if ($1 instanceof Eq) {
            _block$1 = new Ascending();
          } else {
            _block$1 = new Descending();
          }
          let direction$1 = _block$1;
          loop$list = rest$2;
          loop$compare = compare4;
          loop$growing = toList([new$1]);
          loop$direction = direction$1;
          loop$prev = next;
          loop$acc = acc$1;
        }
      } else {
        loop$list = rest$1;
        loop$compare = compare4;
        loop$growing = growing$1;
        loop$direction = direction;
        loop$prev = new$1;
        loop$acc = acc;
      }
    }
  }
}
function merge_ascendings(loop$list1, loop$list2, loop$compare, loop$acc) {
  while (true) {
    let list1 = loop$list1;
    let list22 = loop$list2;
    let compare4 = loop$compare;
    let acc = loop$acc;
    if (list1 instanceof Empty) {
      let list4 = list22;
      return reverse_and_prepend(list4, acc);
    } else if (list22 instanceof Empty) {
      let list4 = list1;
      return reverse_and_prepend(list4, acc);
    } else {
      let first1 = list1.head;
      let rest1 = list1.tail;
      let first22 = list22.head;
      let rest2 = list22.tail;
      let $ = compare4(first1, first22);
      if ($ instanceof Lt) {
        loop$list1 = rest1;
        loop$list2 = list22;
        loop$compare = compare4;
        loop$acc = prepend(first1, acc);
      } else if ($ instanceof Eq) {
        loop$list1 = list1;
        loop$list2 = rest2;
        loop$compare = compare4;
        loop$acc = prepend(first22, acc);
      } else {
        loop$list1 = list1;
        loop$list2 = rest2;
        loop$compare = compare4;
        loop$acc = prepend(first22, acc);
      }
    }
  }
}
function merge_ascending_pairs(loop$sequences, loop$compare, loop$acc) {
  while (true) {
    let sequences2 = loop$sequences;
    let compare4 = loop$compare;
    let acc = loop$acc;
    if (sequences2 instanceof Empty) {
      return reverse(acc);
    } else {
      let $ = sequences2.tail;
      if ($ instanceof Empty) {
        let sequence = sequences2.head;
        return reverse(prepend(reverse(sequence), acc));
      } else {
        let ascending1 = sequences2.head;
        let ascending2 = $.head;
        let rest$1 = $.tail;
        let descending = merge_ascendings(
          ascending1,
          ascending2,
          compare4,
          toList([])
        );
        loop$sequences = rest$1;
        loop$compare = compare4;
        loop$acc = prepend(descending, acc);
      }
    }
  }
}
function merge_descendings(loop$list1, loop$list2, loop$compare, loop$acc) {
  while (true) {
    let list1 = loop$list1;
    let list22 = loop$list2;
    let compare4 = loop$compare;
    let acc = loop$acc;
    if (list1 instanceof Empty) {
      let list4 = list22;
      return reverse_and_prepend(list4, acc);
    } else if (list22 instanceof Empty) {
      let list4 = list1;
      return reverse_and_prepend(list4, acc);
    } else {
      let first1 = list1.head;
      let rest1 = list1.tail;
      let first22 = list22.head;
      let rest2 = list22.tail;
      let $ = compare4(first1, first22);
      if ($ instanceof Lt) {
        loop$list1 = list1;
        loop$list2 = rest2;
        loop$compare = compare4;
        loop$acc = prepend(first22, acc);
      } else if ($ instanceof Eq) {
        loop$list1 = rest1;
        loop$list2 = list22;
        loop$compare = compare4;
        loop$acc = prepend(first1, acc);
      } else {
        loop$list1 = rest1;
        loop$list2 = list22;
        loop$compare = compare4;
        loop$acc = prepend(first1, acc);
      }
    }
  }
}
function merge_descending_pairs(loop$sequences, loop$compare, loop$acc) {
  while (true) {
    let sequences2 = loop$sequences;
    let compare4 = loop$compare;
    let acc = loop$acc;
    if (sequences2 instanceof Empty) {
      return reverse(acc);
    } else {
      let $ = sequences2.tail;
      if ($ instanceof Empty) {
        let sequence = sequences2.head;
        return reverse(prepend(reverse(sequence), acc));
      } else {
        let descending1 = sequences2.head;
        let descending2 = $.head;
        let rest$1 = $.tail;
        let ascending = merge_descendings(
          descending1,
          descending2,
          compare4,
          toList([])
        );
        loop$sequences = rest$1;
        loop$compare = compare4;
        loop$acc = prepend(ascending, acc);
      }
    }
  }
}
function merge_all(loop$sequences, loop$direction, loop$compare) {
  while (true) {
    let sequences2 = loop$sequences;
    let direction = loop$direction;
    let compare4 = loop$compare;
    if (sequences2 instanceof Empty) {
      return toList([]);
    } else if (direction instanceof Ascending) {
      let $ = sequences2.tail;
      if ($ instanceof Empty) {
        let sequence = sequences2.head;
        return sequence;
      } else {
        let sequences$1 = merge_ascending_pairs(sequences2, compare4, toList([]));
        loop$sequences = sequences$1;
        loop$direction = new Descending();
        loop$compare = compare4;
      }
    } else {
      let $ = sequences2.tail;
      if ($ instanceof Empty) {
        let sequence = sequences2.head;
        return reverse(sequence);
      } else {
        let sequences$1 = merge_descending_pairs(sequences2, compare4, toList([]));
        loop$sequences = sequences$1;
        loop$direction = new Ascending();
        loop$compare = compare4;
      }
    }
  }
}
function sort(list4, compare4) {
  if (list4 instanceof Empty) {
    return toList([]);
  } else {
    let $ = list4.tail;
    if ($ instanceof Empty) {
      let x = list4.head;
      return toList([x]);
    } else {
      let x = list4.head;
      let y = $.head;
      let rest$1 = $.tail;
      let _block;
      let $1 = compare4(x, y);
      if ($1 instanceof Lt) {
        _block = new Ascending();
      } else if ($1 instanceof Eq) {
        _block = new Ascending();
      } else {
        _block = new Descending();
      }
      let direction = _block;
      let sequences$1 = sequences(
        rest$1,
        compare4,
        toList([x]),
        direction,
        y,
        toList([])
      );
      return merge_all(sequences$1, new Ascending(), compare4);
    }
  }
}
function key_find(keyword_list, desired_key) {
  return find_map(
    keyword_list,
    (keyword) => {
      let key = keyword[0];
      let value = keyword[1];
      let $ = isEqual(key, desired_key);
      if ($) {
        return new Ok(value);
      } else {
        return new Error(void 0);
      }
    }
  );
}
function last(loop$list) {
  while (true) {
    let list4 = loop$list;
    if (list4 instanceof Empty) {
      return new Error(void 0);
    } else {
      let $ = list4.tail;
      if ($ instanceof Empty) {
        let last$1 = list4.head;
        return new Ok(last$1);
      } else {
        let rest$1 = $;
        loop$list = rest$1;
      }
    }
  }
}

// build/dev/javascript/gleam_stdlib/gleam/string.mjs
function slice(string5, idx, len) {
  let $ = len < 0;
  if ($) {
    return "";
  } else {
    let $1 = idx < 0;
    if ($1) {
      let translated_idx = string_length(string5) + idx;
      let $2 = translated_idx < 0;
      if ($2) {
        return "";
      } else {
        return string_slice(string5, translated_idx, len);
      }
    } else {
      return string_slice(string5, idx, len);
    }
  }
}
function drop_end(string5, num_graphemes) {
  let $ = num_graphemes < 0;
  if ($) {
    return string5;
  } else {
    return slice(string5, 0, string_length(string5) - num_graphemes);
  }
}
function append2(first3, second2) {
  return first3 + second2;
}
function concat_loop(loop$strings, loop$accumulator) {
  while (true) {
    let strings = loop$strings;
    let accumulator = loop$accumulator;
    if (strings instanceof Empty) {
      return accumulator;
    } else {
      let string5 = strings.head;
      let strings$1 = strings.tail;
      loop$strings = strings$1;
      loop$accumulator = accumulator + string5;
    }
  }
}
function concat2(strings) {
  return concat_loop(strings, "");
}
function repeat_loop(loop$string, loop$times, loop$acc) {
  while (true) {
    let string5 = loop$string;
    let times = loop$times;
    let acc = loop$acc;
    let $ = times <= 0;
    if ($) {
      return acc;
    } else {
      loop$string = string5;
      loop$times = times - 1;
      loop$acc = acc + string5;
    }
  }
}
function repeat(string5, times) {
  return repeat_loop(string5, times, "");
}
function join_loop(loop$strings, loop$separator, loop$accumulator) {
  while (true) {
    let strings = loop$strings;
    let separator = loop$separator;
    let accumulator = loop$accumulator;
    if (strings instanceof Empty) {
      return accumulator;
    } else {
      let string5 = strings.head;
      let strings$1 = strings.tail;
      loop$strings = strings$1;
      loop$separator = separator;
      loop$accumulator = accumulator + separator + string5;
    }
  }
}
function join(strings, separator) {
  if (strings instanceof Empty) {
    return "";
  } else {
    let first$1 = strings.head;
    let rest = strings.tail;
    return join_loop(rest, separator, first$1);
  }
}
function capitalise(string5) {
  let $ = pop_grapheme(string5);
  if ($ instanceof Ok) {
    let first$1 = $[0][0];
    let rest = $[0][1];
    return append2(uppercase(first$1), lowercase(rest));
  } else {
    return "";
  }
}

// build/dev/javascript/gleam_stdlib/gleam/dynamic/decode.mjs
var Decoder = class extends CustomType {
  constructor(function$) {
    super();
    this.function = function$;
  }
};
function run(data, decoder) {
  let $ = decoder.function(data);
  let maybe_invalid_data = $[0];
  let errors = $[1];
  if (errors instanceof Empty) {
    return new Ok(maybe_invalid_data);
  } else {
    return new Error(errors);
  }
}
function map2(decoder, transformer) {
  return new Decoder(
    (d) => {
      let $ = decoder.function(d);
      let data = $[0];
      let errors = $[1];
      return [transformer(data), errors];
    }
  );
}

// build/dev/javascript/gleam_stdlib/gleam_stdlib.mjs
var Nil = void 0;
var NOT_FOUND = {};
function parse_int(value) {
  if (/^[-+]?(\d+)$/.test(value)) {
    return new Ok(parseInt(value));
  } else {
    return new Error(Nil);
  }
}
function to_string(term) {
  return term.toString();
}
function string_length(string5) {
  if (string5 === "") {
    return 0;
  }
  const iterator = graphemes_iterator(string5);
  if (iterator) {
    let i = 0;
    for (const _ of iterator) {
      i++;
    }
    return i;
  } else {
    return string5.match(/./gsu).length;
  }
}
var segmenter = void 0;
function graphemes_iterator(string5) {
  if (globalThis.Intl && Intl.Segmenter) {
    segmenter ||= new Intl.Segmenter();
    return segmenter.segment(string5)[Symbol.iterator]();
  }
}
function pop_grapheme(string5) {
  let first3;
  const iterator = graphemes_iterator(string5);
  if (iterator) {
    first3 = iterator.next().value?.segment;
  } else {
    first3 = string5.match(/./su)?.[0];
  }
  if (first3) {
    return new Ok([first3, string5.slice(first3.length)]);
  } else {
    return new Error(Nil);
  }
}
function lowercase(string5) {
  return string5.toLowerCase();
}
function uppercase(string5) {
  return string5.toUpperCase();
}
function string_slice(string5, idx, len) {
  if (len <= 0 || idx >= string5.length) {
    return "";
  }
  const iterator = graphemes_iterator(string5);
  if (iterator) {
    while (idx-- > 0) {
      iterator.next();
    }
    let result = "";
    while (len-- > 0) {
      const v = iterator.next().value;
      if (v === void 0) {
        break;
      }
      result += v.segment;
    }
    return result;
  } else {
    return string5.match(/./gsu).slice(idx, idx + len).join("");
  }
}
function starts_with(haystack, needle) {
  return haystack.startsWith(needle);
}
var unicode_whitespaces = [
  " ",
  // Space
  "	",
  // Horizontal tab
  "\n",
  // Line feed
  "\v",
  // Vertical tab
  "\f",
  // Form feed
  "\r",
  // Carriage return
  "\x85",
  // Next line
  "\u2028",
  // Line separator
  "\u2029"
  // Paragraph separator
].join("");
var trim_start_regex = /* @__PURE__ */ new RegExp(
  `^[${unicode_whitespaces}]*`
);
var trim_end_regex = /* @__PURE__ */ new RegExp(`[${unicode_whitespaces}]*$`);
function new_map() {
  return Dict.new();
}
function map_to_list(map4) {
  return List.fromArray(map4.entries());
}
function map_remove(key, map4) {
  return map4.delete(key);
}
function map_get(map4, key) {
  const value = map4.get(key, NOT_FOUND);
  if (value === NOT_FOUND) {
    return new Error(Nil);
  }
  return new Ok(value);
}
function map_insert(key, value, map4) {
  return map4.set(key, value);
}

// build/dev/javascript/gleam_stdlib/gleam/dict.mjs
function do_has_key(key, dict3) {
  return !isEqual(map_get(dict3, key), new Error(void 0));
}
function has_key(dict3, key) {
  return do_has_key(key, dict3);
}
function insert(dict3, key, value) {
  return map_insert(key, value, dict3);
}
function from_list_loop(loop$list, loop$initial) {
  while (true) {
    let list4 = loop$list;
    let initial = loop$initial;
    if (list4 instanceof Empty) {
      return initial;
    } else {
      let rest = list4.tail;
      let key = list4.head[0];
      let value = list4.head[1];
      loop$list = rest;
      loop$initial = insert(initial, key, value);
    }
  }
}
function from_list(list4) {
  return from_list_loop(list4, new_map());
}
function insert_pair(dict3, pair2) {
  return insert(dict3, pair2[0], pair2[1]);
}
function fold_inserts(loop$new_entries, loop$dict) {
  while (true) {
    let new_entries = loop$new_entries;
    let dict3 = loop$dict;
    if (new_entries instanceof Empty) {
      return dict3;
    } else {
      let first3 = new_entries.head;
      let rest = new_entries.tail;
      loop$new_entries = rest;
      loop$dict = insert_pair(dict3, first3);
    }
  }
}
function merge(dict3, new_entries) {
  let _pipe = new_entries;
  let _pipe$1 = map_to_list(_pipe);
  return fold_inserts(_pipe$1, dict3);
}
function delete$(dict3, key) {
  return map_remove(key, dict3);
}
function drop(loop$dict, loop$disallowed_keys) {
  while (true) {
    let dict3 = loop$dict;
    let disallowed_keys = loop$disallowed_keys;
    if (disallowed_keys instanceof Empty) {
      return dict3;
    } else {
      let first3 = disallowed_keys.head;
      let rest = disallowed_keys.tail;
      loop$dict = delete$(dict3, first3);
      loop$disallowed_keys = rest;
    }
  }
}

// build/dev/javascript/gleam_stdlib/gleam/pair.mjs
function first(pair2) {
  let a = pair2[0];
  return a;
}
function second(pair2) {
  let a = pair2[1];
  return a;
}
function map_first(pair2, fun) {
  let a = pair2[0];
  let b = pair2[1];
  return [fun(a), b];
}

// build/dev/javascript/gleam_stdlib/gleam/result.mjs
function map3(result, fun) {
  if (result instanceof Ok) {
    let x = result[0];
    return new Ok(fun(x));
  } else {
    let e = result[0];
    return new Error(e);
  }
}
function try$(result, fun) {
  if (result instanceof Ok) {
    let x = result[0];
    return fun(x);
  } else {
    let e = result[0];
    return new Error(e);
  }
}
function unwrap(result, default$) {
  if (result instanceof Ok) {
    let v = result[0];
    return v;
  } else {
    return default$;
  }
}
function lazy_or(first3, second2) {
  if (first3 instanceof Ok) {
    return first3;
  } else {
    return second2();
  }
}
function replace_error(result, error) {
  if (result instanceof Ok) {
    let x = result[0];
    return new Ok(x);
  } else {
    return new Error(error);
  }
}

// build/dev/javascript/gleam_stdlib/gleam/function.mjs
function identity2(x) {
  return x;
}

// build/dev/javascript/lustre/lustre/internals/constants.ffi.mjs
var document = () => globalThis?.document;
var NAMESPACE_HTML = "http://www.w3.org/1999/xhtml";
var ELEMENT_NODE = 1;
var TEXT_NODE = 3;
var SUPPORTS_MOVE_BEFORE = !!globalThis.HTMLElement?.prototype?.moveBefore;

// build/dev/javascript/lustre/lustre/internals/constants.mjs
var empty_list = /* @__PURE__ */ toList([]);
var option_none = /* @__PURE__ */ new None();

// build/dev/javascript/lustre/lustre/vdom/vattr.ffi.mjs
var GT = /* @__PURE__ */ new Gt();
var LT = /* @__PURE__ */ new Lt();
var EQ = /* @__PURE__ */ new Eq();
function compare3(a, b) {
  if (a.name === b.name) {
    return EQ;
  } else if (a.name < b.name) {
    return LT;
  } else {
    return GT;
  }
}

// build/dev/javascript/lustre/lustre/vdom/vattr.mjs
var Attribute = class extends CustomType {
  constructor(kind, name, value) {
    super();
    this.kind = kind;
    this.name = name;
    this.value = value;
  }
};
var Property = class extends CustomType {
  constructor(kind, name, value) {
    super();
    this.kind = kind;
    this.name = name;
    this.value = value;
  }
};
var Event2 = class extends CustomType {
  constructor(kind, name, handler, include, prevent_default, stop_propagation, immediate, debounce, throttle) {
    super();
    this.kind = kind;
    this.name = name;
    this.handler = handler;
    this.include = include;
    this.prevent_default = prevent_default;
    this.stop_propagation = stop_propagation;
    this.immediate = immediate;
    this.debounce = debounce;
    this.throttle = throttle;
  }
};
var Handler = class extends CustomType {
  constructor(prevent_default, stop_propagation, message) {
    super();
    this.prevent_default = prevent_default;
    this.stop_propagation = stop_propagation;
    this.message = message;
  }
};
function merge2(loop$attributes, loop$merged) {
  while (true) {
    let attributes = loop$attributes;
    let merged = loop$merged;
    if (attributes instanceof Empty) {
      return merged;
    } else {
      let $ = attributes.head;
      if ($ instanceof Attribute) {
        let $1 = $.name;
        if ($1 === "") {
          let rest = attributes.tail;
          loop$attributes = rest;
          loop$merged = merged;
        } else if ($1 === "class") {
          let $2 = $.value;
          if ($2 === "") {
            let rest = attributes.tail;
            loop$attributes = rest;
            loop$merged = merged;
          } else {
            let $3 = attributes.tail;
            if ($3 instanceof Empty) {
              let attribute$1 = $;
              let rest = $3;
              loop$attributes = rest;
              loop$merged = prepend(attribute$1, merged);
            } else {
              let $4 = $3.head;
              if ($4 instanceof Attribute) {
                let $5 = $4.name;
                if ($5 === "class") {
                  let kind = $.kind;
                  let class1 = $2;
                  let rest = $3.tail;
                  let class2 = $4.value;
                  let value = class1 + " " + class2;
                  let attribute$1 = new Attribute(kind, "class", value);
                  loop$attributes = prepend(attribute$1, rest);
                  loop$merged = merged;
                } else {
                  let attribute$1 = $;
                  let rest = $3;
                  loop$attributes = rest;
                  loop$merged = prepend(attribute$1, merged);
                }
              } else {
                let attribute$1 = $;
                let rest = $3;
                loop$attributes = rest;
                loop$merged = prepend(attribute$1, merged);
              }
            }
          }
        } else if ($1 === "style") {
          let $2 = $.value;
          if ($2 === "") {
            let rest = attributes.tail;
            loop$attributes = rest;
            loop$merged = merged;
          } else {
            let $3 = attributes.tail;
            if ($3 instanceof Empty) {
              let attribute$1 = $;
              let rest = $3;
              loop$attributes = rest;
              loop$merged = prepend(attribute$1, merged);
            } else {
              let $4 = $3.head;
              if ($4 instanceof Attribute) {
                let $5 = $4.name;
                if ($5 === "style") {
                  let kind = $.kind;
                  let style1 = $2;
                  let rest = $3.tail;
                  let style2 = $4.value;
                  let value = style1 + ";" + style2;
                  let attribute$1 = new Attribute(kind, "style", value);
                  loop$attributes = prepend(attribute$1, rest);
                  loop$merged = merged;
                } else {
                  let attribute$1 = $;
                  let rest = $3;
                  loop$attributes = rest;
                  loop$merged = prepend(attribute$1, merged);
                }
              } else {
                let attribute$1 = $;
                let rest = $3;
                loop$attributes = rest;
                loop$merged = prepend(attribute$1, merged);
              }
            }
          }
        } else {
          let attribute$1 = $;
          let rest = attributes.tail;
          loop$attributes = rest;
          loop$merged = prepend(attribute$1, merged);
        }
      } else {
        let attribute$1 = $;
        let rest = attributes.tail;
        loop$attributes = rest;
        loop$merged = prepend(attribute$1, merged);
      }
    }
  }
}
function prepare(attributes) {
  if (attributes instanceof Empty) {
    return attributes;
  } else {
    let $ = attributes.tail;
    if ($ instanceof Empty) {
      return attributes;
    } else {
      let _pipe = attributes;
      let _pipe$1 = sort(_pipe, (a, b) => {
        return compare3(b, a);
      });
      return merge2(_pipe$1, empty_list);
    }
  }
}
var attribute_kind = 0;
function attribute(name, value) {
  return new Attribute(attribute_kind, name, value);
}
var property_kind = 1;
var event_kind = 2;
var never_kind = 0;
var always_kind = 2;

// build/dev/javascript/lustre/lustre/attribute.mjs
function attribute2(name, value) {
  return attribute(name, value);
}
function class$(name) {
  return attribute2("class", name);
}

// build/dev/javascript/lustre/lustre/effect.mjs
var Effect = class extends CustomType {
  constructor(synchronous, before_paint2, after_paint) {
    super();
    this.synchronous = synchronous;
    this.before_paint = before_paint2;
    this.after_paint = after_paint;
  }
};
var empty = /* @__PURE__ */ new Effect(
  /* @__PURE__ */ toList([]),
  /* @__PURE__ */ toList([]),
  /* @__PURE__ */ toList([])
);
function none() {
  return empty;
}
function from(effect) {
  let task = (actions) => {
    let dispatch = actions.dispatch;
    return effect(dispatch);
  };
  let _record = empty;
  return new Effect(toList([task]), _record.before_paint, _record.after_paint);
}
function batch(effects) {
  return fold(
    effects,
    empty,
    (acc, eff) => {
      return new Effect(
        fold(eff.synchronous, acc.synchronous, prepend2),
        fold(eff.before_paint, acc.before_paint, prepend2),
        fold(eff.after_paint, acc.after_paint, prepend2)
      );
    }
  );
}

// build/dev/javascript/lustre/lustre/internals/mutable_map.ffi.mjs
function empty2() {
  return null;
}
function get(map4, key) {
  const value = map4?.get(key);
  if (value != null) {
    return new Ok(value);
  } else {
    return new Error(void 0);
  }
}
function has_key2(map4, key) {
  return map4 && map4.has(key);
}
function insert2(map4, key, value) {
  map4 ??= /* @__PURE__ */ new Map();
  map4.set(key, value);
  return map4;
}
function remove(map4, key) {
  map4?.delete(key);
  return map4;
}

// build/dev/javascript/lustre/lustre/vdom/path.mjs
var Root = class extends CustomType {
};
var Key = class extends CustomType {
  constructor(key, parent) {
    super();
    this.key = key;
    this.parent = parent;
  }
};
var Index = class extends CustomType {
  constructor(index3, parent) {
    super();
    this.index = index3;
    this.parent = parent;
  }
};
function do_matches(loop$path, loop$candidates) {
  while (true) {
    let path = loop$path;
    let candidates = loop$candidates;
    if (candidates instanceof Empty) {
      return false;
    } else {
      let candidate = candidates.head;
      let rest = candidates.tail;
      let $ = starts_with(path, candidate);
      if ($) {
        return true;
      } else {
        loop$path = path;
        loop$candidates = rest;
      }
    }
  }
}
function add2(parent, index3, key) {
  if (key === "") {
    return new Index(index3, parent);
  } else {
    return new Key(key, parent);
  }
}
var root2 = /* @__PURE__ */ new Root();
var separator_element = "	";
function do_to_string(loop$path, loop$acc) {
  while (true) {
    let path = loop$path;
    let acc = loop$acc;
    if (path instanceof Root) {
      if (acc instanceof Empty) {
        return "";
      } else {
        let segments = acc.tail;
        return concat2(segments);
      }
    } else if (path instanceof Key) {
      let key = path.key;
      let parent = path.parent;
      loop$path = parent;
      loop$acc = prepend(separator_element, prepend(key, acc));
    } else {
      let index3 = path.index;
      let parent = path.parent;
      loop$path = parent;
      loop$acc = prepend(
        separator_element,
        prepend(to_string(index3), acc)
      );
    }
  }
}
function to_string2(path) {
  return do_to_string(path, toList([]));
}
function matches(path, candidates) {
  if (candidates instanceof Empty) {
    return false;
  } else {
    return do_matches(to_string2(path), candidates);
  }
}
var separator_event = "\n";
function event(path, event2) {
  return do_to_string(path, toList([separator_event, event2]));
}

// build/dev/javascript/lustre/lustre/vdom/vnode.mjs
var Fragment = class extends CustomType {
  constructor(kind, key, mapper, children, keyed_children) {
    super();
    this.kind = kind;
    this.key = key;
    this.mapper = mapper;
    this.children = children;
    this.keyed_children = keyed_children;
  }
};
var Element = class extends CustomType {
  constructor(kind, key, mapper, namespace, tag, attributes, children, keyed_children, self_closing, void$) {
    super();
    this.kind = kind;
    this.key = key;
    this.mapper = mapper;
    this.namespace = namespace;
    this.tag = tag;
    this.attributes = attributes;
    this.children = children;
    this.keyed_children = keyed_children;
    this.self_closing = self_closing;
    this.void = void$;
  }
};
var Text = class extends CustomType {
  constructor(kind, key, mapper, content) {
    super();
    this.kind = kind;
    this.key = key;
    this.mapper = mapper;
    this.content = content;
  }
};
var UnsafeInnerHtml = class extends CustomType {
  constructor(kind, key, mapper, namespace, tag, attributes, inner_html) {
    super();
    this.kind = kind;
    this.key = key;
    this.mapper = mapper;
    this.namespace = namespace;
    this.tag = tag;
    this.attributes = attributes;
    this.inner_html = inner_html;
  }
};
function is_void_element(tag, namespace) {
  if (namespace === "") {
    if (tag === "area") {
      return true;
    } else if (tag === "base") {
      return true;
    } else if (tag === "br") {
      return true;
    } else if (tag === "col") {
      return true;
    } else if (tag === "embed") {
      return true;
    } else if (tag === "hr") {
      return true;
    } else if (tag === "img") {
      return true;
    } else if (tag === "input") {
      return true;
    } else if (tag === "link") {
      return true;
    } else if (tag === "meta") {
      return true;
    } else if (tag === "param") {
      return true;
    } else if (tag === "source") {
      return true;
    } else if (tag === "track") {
      return true;
    } else if (tag === "wbr") {
      return true;
    } else {
      return false;
    }
  } else {
    return false;
  }
}
function to_keyed(key, node) {
  if (node instanceof Fragment) {
    let _record = node;
    return new Fragment(
      _record.kind,
      key,
      _record.mapper,
      _record.children,
      _record.keyed_children
    );
  } else if (node instanceof Element) {
    let _record = node;
    return new Element(
      _record.kind,
      key,
      _record.mapper,
      _record.namespace,
      _record.tag,
      _record.attributes,
      _record.children,
      _record.keyed_children,
      _record.self_closing,
      _record.void
    );
  } else if (node instanceof Text) {
    let _record = node;
    return new Text(_record.kind, key, _record.mapper, _record.content);
  } else {
    let _record = node;
    return new UnsafeInnerHtml(
      _record.kind,
      key,
      _record.mapper,
      _record.namespace,
      _record.tag,
      _record.attributes,
      _record.inner_html
    );
  }
}
var fragment_kind = 0;
function fragment(key, mapper, children, keyed_children) {
  return new Fragment(fragment_kind, key, mapper, children, keyed_children);
}
var element_kind = 1;
function element(key, mapper, namespace, tag, attributes, children, keyed_children, self_closing, void$) {
  return new Element(
    element_kind,
    key,
    mapper,
    namespace,
    tag,
    prepare(attributes),
    children,
    keyed_children,
    self_closing,
    void$ || is_void_element(tag, namespace)
  );
}
var text_kind = 2;
function text(key, mapper, content) {
  return new Text(text_kind, key, mapper, content);
}
var unsafe_inner_html_kind = 3;

// build/dev/javascript/lustre/lustre/internals/equals.ffi.mjs
var isReferenceEqual = (a, b) => a === b;
var isEqual2 = (a, b) => {
  if (a === b) {
    return true;
  }
  if (a == null || b == null) {
    return false;
  }
  const type = typeof a;
  if (type !== typeof b) {
    return false;
  }
  if (type !== "object") {
    return false;
  }
  const ctor = a.constructor;
  if (ctor !== b.constructor) {
    return false;
  }
  if (Array.isArray(a)) {
    return areArraysEqual(a, b);
  }
  return areObjectsEqual(a, b);
};
var areArraysEqual = (a, b) => {
  let index3 = a.length;
  if (index3 !== b.length) {
    return false;
  }
  while (index3--) {
    if (!isEqual2(a[index3], b[index3])) {
      return false;
    }
  }
  return true;
};
var areObjectsEqual = (a, b) => {
  const properties = Object.keys(a);
  let index3 = properties.length;
  if (Object.keys(b).length !== index3) {
    return false;
  }
  while (index3--) {
    const property3 = properties[index3];
    if (!Object.hasOwn(b, property3)) {
      return false;
    }
    if (!isEqual2(a[property3], b[property3])) {
      return false;
    }
  }
  return true;
};

// build/dev/javascript/lustre/lustre/vdom/events.mjs
var Events = class extends CustomType {
  constructor(handlers, dispatched_paths, next_dispatched_paths) {
    super();
    this.handlers = handlers;
    this.dispatched_paths = dispatched_paths;
    this.next_dispatched_paths = next_dispatched_paths;
  }
};
function new$3() {
  return new Events(
    empty2(),
    empty_list,
    empty_list
  );
}
function tick(events) {
  return new Events(
    events.handlers,
    events.next_dispatched_paths,
    empty_list
  );
}
function do_remove_event(handlers, path, name) {
  return remove(handlers, event(path, name));
}
function remove_event(events, path, name) {
  let handlers = do_remove_event(events.handlers, path, name);
  let _record = events;
  return new Events(
    handlers,
    _record.dispatched_paths,
    _record.next_dispatched_paths
  );
}
function remove_attributes(handlers, path, attributes) {
  return fold(
    attributes,
    handlers,
    (events, attribute3) => {
      if (attribute3 instanceof Event2) {
        let name = attribute3.name;
        return do_remove_event(events, path, name);
      } else {
        return events;
      }
    }
  );
}
function handle(events, path, name, event2) {
  let next_dispatched_paths = prepend(path, events.next_dispatched_paths);
  let _block;
  let _record = events;
  _block = new Events(
    _record.handlers,
    _record.dispatched_paths,
    next_dispatched_paths
  );
  let events$1 = _block;
  let $ = get(
    events$1.handlers,
    path + separator_event + name
  );
  if ($ instanceof Ok) {
    let handler = $[0];
    return [events$1, run(event2, handler)];
  } else {
    return [events$1, new Error(toList([]))];
  }
}
function has_dispatched_events(events, path) {
  return matches(path, events.dispatched_paths);
}
function do_add_event(handlers, mapper, path, name, handler) {
  return insert2(
    handlers,
    event(path, name),
    map2(
      handler,
      (handler2) => {
        let _record = handler2;
        return new Handler(
          _record.prevent_default,
          _record.stop_propagation,
          identity2(mapper)(handler2.message)
        );
      }
    )
  );
}
function add_event(events, mapper, path, name, handler) {
  let handlers = do_add_event(events.handlers, mapper, path, name, handler);
  let _record = events;
  return new Events(
    handlers,
    _record.dispatched_paths,
    _record.next_dispatched_paths
  );
}
function add_attributes(handlers, mapper, path, attributes) {
  return fold(
    attributes,
    handlers,
    (events, attribute3) => {
      if (attribute3 instanceof Event2) {
        let name = attribute3.name;
        let handler = attribute3.handler;
        return do_add_event(events, mapper, path, name, handler);
      } else {
        return events;
      }
    }
  );
}
function compose_mapper(mapper, child_mapper) {
  let $ = isReferenceEqual(mapper, identity2);
  let $1 = isReferenceEqual(child_mapper, identity2);
  if ($1) {
    return mapper;
  } else if ($) {
    return child_mapper;
  } else {
    return (msg) => {
      return mapper(child_mapper(msg));
    };
  }
}
function do_remove_children(loop$handlers, loop$path, loop$child_index, loop$children) {
  while (true) {
    let handlers = loop$handlers;
    let path = loop$path;
    let child_index = loop$child_index;
    let children = loop$children;
    if (children instanceof Empty) {
      return handlers;
    } else {
      let child = children.head;
      let rest = children.tail;
      let _pipe = handlers;
      let _pipe$1 = do_remove_child(_pipe, path, child_index, child);
      loop$handlers = _pipe$1;
      loop$path = path;
      loop$child_index = child_index + 1;
      loop$children = rest;
    }
  }
}
function do_remove_child(handlers, parent, child_index, child) {
  if (child instanceof Fragment) {
    let children = child.children;
    let path = add2(parent, child_index, child.key);
    return do_remove_children(handlers, path, 0, children);
  } else if (child instanceof Element) {
    let attributes = child.attributes;
    let children = child.children;
    let path = add2(parent, child_index, child.key);
    let _pipe = handlers;
    let _pipe$1 = remove_attributes(_pipe, path, attributes);
    return do_remove_children(_pipe$1, path, 0, children);
  } else if (child instanceof Text) {
    return handlers;
  } else {
    let attributes = child.attributes;
    let path = add2(parent, child_index, child.key);
    return remove_attributes(handlers, path, attributes);
  }
}
function remove_child(events, parent, child_index, child) {
  let handlers = do_remove_child(events.handlers, parent, child_index, child);
  let _record = events;
  return new Events(
    handlers,
    _record.dispatched_paths,
    _record.next_dispatched_paths
  );
}
function do_add_children(loop$handlers, loop$mapper, loop$path, loop$child_index, loop$children) {
  while (true) {
    let handlers = loop$handlers;
    let mapper = loop$mapper;
    let path = loop$path;
    let child_index = loop$child_index;
    let children = loop$children;
    if (children instanceof Empty) {
      return handlers;
    } else {
      let child = children.head;
      let rest = children.tail;
      let _pipe = handlers;
      let _pipe$1 = do_add_child(_pipe, mapper, path, child_index, child);
      loop$handlers = _pipe$1;
      loop$mapper = mapper;
      loop$path = path;
      loop$child_index = child_index + 1;
      loop$children = rest;
    }
  }
}
function do_add_child(handlers, mapper, parent, child_index, child) {
  if (child instanceof Fragment) {
    let children = child.children;
    let path = add2(parent, child_index, child.key);
    let composed_mapper = compose_mapper(mapper, child.mapper);
    return do_add_children(handlers, composed_mapper, path, 0, children);
  } else if (child instanceof Element) {
    let attributes = child.attributes;
    let children = child.children;
    let path = add2(parent, child_index, child.key);
    let composed_mapper = compose_mapper(mapper, child.mapper);
    let _pipe = handlers;
    let _pipe$1 = add_attributes(_pipe, composed_mapper, path, attributes);
    return do_add_children(_pipe$1, composed_mapper, path, 0, children);
  } else if (child instanceof Text) {
    return handlers;
  } else {
    let attributes = child.attributes;
    let path = add2(parent, child_index, child.key);
    let composed_mapper = compose_mapper(mapper, child.mapper);
    return add_attributes(handlers, composed_mapper, path, attributes);
  }
}
function add_child(events, mapper, parent, index3, child) {
  let handlers = do_add_child(events.handlers, mapper, parent, index3, child);
  let _record = events;
  return new Events(
    handlers,
    _record.dispatched_paths,
    _record.next_dispatched_paths
  );
}
function add_children(events, mapper, path, child_index, children) {
  let handlers = do_add_children(
    events.handlers,
    mapper,
    path,
    child_index,
    children
  );
  let _record = events;
  return new Events(
    handlers,
    _record.dispatched_paths,
    _record.next_dispatched_paths
  );
}

// build/dev/javascript/lustre/lustre/element.mjs
function element2(tag, attributes, children) {
  return element(
    "",
    identity2,
    "",
    tag,
    attributes,
    children,
    empty2(),
    false,
    false
  );
}
function text2(content) {
  return text("", identity2, content);
}
function none2() {
  return text("", identity2, "");
}

// build/dev/javascript/lustre/lustre/element/html.mjs
function text3(content) {
  return text2(content);
}
function footer(attrs, children) {
  return element2("footer", attrs, children);
}
function div(attrs, children) {
  return element2("div", attrs, children);
}
function pre(attrs, children) {
  return element2("pre", attrs, children);
}
function code(attrs, children) {
  return element2("code", attrs, children);
}
function span(attrs, children) {
  return element2("span", attrs, children);
}

// build/dev/javascript/lustre/lustre/vdom/patch.mjs
var Patch = class extends CustomType {
  constructor(index3, removed, changes, children) {
    super();
    this.index = index3;
    this.removed = removed;
    this.changes = changes;
    this.children = children;
  }
};
var ReplaceText = class extends CustomType {
  constructor(kind, content) {
    super();
    this.kind = kind;
    this.content = content;
  }
};
var ReplaceInnerHtml = class extends CustomType {
  constructor(kind, inner_html) {
    super();
    this.kind = kind;
    this.inner_html = inner_html;
  }
};
var Update = class extends CustomType {
  constructor(kind, added, removed) {
    super();
    this.kind = kind;
    this.added = added;
    this.removed = removed;
  }
};
var Move = class extends CustomType {
  constructor(kind, key, before) {
    super();
    this.kind = kind;
    this.key = key;
    this.before = before;
  }
};
var Replace = class extends CustomType {
  constructor(kind, index3, with$) {
    super();
    this.kind = kind;
    this.index = index3;
    this.with = with$;
  }
};
var Remove = class extends CustomType {
  constructor(kind, index3) {
    super();
    this.kind = kind;
    this.index = index3;
  }
};
var Insert = class extends CustomType {
  constructor(kind, children, before) {
    super();
    this.kind = kind;
    this.children = children;
    this.before = before;
  }
};
function new$5(index3, removed, changes, children) {
  return new Patch(index3, removed, changes, children);
}
var replace_text_kind = 0;
function replace_text(content) {
  return new ReplaceText(replace_text_kind, content);
}
var replace_inner_html_kind = 1;
function replace_inner_html(inner_html) {
  return new ReplaceInnerHtml(replace_inner_html_kind, inner_html);
}
var update_kind = 2;
function update(added, removed) {
  return new Update(update_kind, added, removed);
}
var move_kind = 3;
function move(key, before) {
  return new Move(move_kind, key, before);
}
var remove_kind = 4;
function remove2(index3) {
  return new Remove(remove_kind, index3);
}
var replace_kind = 5;
function replace2(index3, with$) {
  return new Replace(replace_kind, index3, with$);
}
var insert_kind = 6;
function insert3(children, before) {
  return new Insert(insert_kind, children, before);
}

// build/dev/javascript/lustre/lustre/vdom/diff.mjs
var Diff = class extends CustomType {
  constructor(patch, events) {
    super();
    this.patch = patch;
    this.events = events;
  }
};
var AttributeChange = class extends CustomType {
  constructor(added, removed, events) {
    super();
    this.added = added;
    this.removed = removed;
    this.events = events;
  }
};
function is_controlled(events, namespace, tag, path) {
  if (tag === "input") {
    if (namespace === "") {
      return has_dispatched_events(events, path);
    } else {
      return false;
    }
  } else if (tag === "select") {
    if (namespace === "") {
      return has_dispatched_events(events, path);
    } else {
      return false;
    }
  } else if (tag === "textarea") {
    if (namespace === "") {
      return has_dispatched_events(events, path);
    } else {
      return false;
    }
  } else {
    return false;
  }
}
function diff_attributes(loop$controlled, loop$path, loop$mapper, loop$events, loop$old, loop$new, loop$added, loop$removed) {
  while (true) {
    let controlled = loop$controlled;
    let path = loop$path;
    let mapper = loop$mapper;
    let events = loop$events;
    let old = loop$old;
    let new$8 = loop$new;
    let added = loop$added;
    let removed = loop$removed;
    if (new$8 instanceof Empty) {
      if (old instanceof Empty) {
        return new AttributeChange(added, removed, events);
      } else {
        let $ = old.head;
        if ($ instanceof Event2) {
          let prev = $;
          let old$1 = old.tail;
          let name = $.name;
          let removed$1 = prepend(prev, removed);
          let events$1 = remove_event(events, path, name);
          loop$controlled = controlled;
          loop$path = path;
          loop$mapper = mapper;
          loop$events = events$1;
          loop$old = old$1;
          loop$new = new$8;
          loop$added = added;
          loop$removed = removed$1;
        } else {
          let prev = $;
          let old$1 = old.tail;
          let removed$1 = prepend(prev, removed);
          loop$controlled = controlled;
          loop$path = path;
          loop$mapper = mapper;
          loop$events = events;
          loop$old = old$1;
          loop$new = new$8;
          loop$added = added;
          loop$removed = removed$1;
        }
      }
    } else if (old instanceof Empty) {
      let $ = new$8.head;
      if ($ instanceof Event2) {
        let next = $;
        let new$1 = new$8.tail;
        let name = $.name;
        let handler = $.handler;
        let added$1 = prepend(next, added);
        let events$1 = add_event(events, mapper, path, name, handler);
        loop$controlled = controlled;
        loop$path = path;
        loop$mapper = mapper;
        loop$events = events$1;
        loop$old = old;
        loop$new = new$1;
        loop$added = added$1;
        loop$removed = removed;
      } else {
        let next = $;
        let new$1 = new$8.tail;
        let added$1 = prepend(next, added);
        loop$controlled = controlled;
        loop$path = path;
        loop$mapper = mapper;
        loop$events = events;
        loop$old = old;
        loop$new = new$1;
        loop$added = added$1;
        loop$removed = removed;
      }
    } else {
      let next = new$8.head;
      let remaining_new = new$8.tail;
      let prev = old.head;
      let remaining_old = old.tail;
      let $ = compare3(prev, next);
      if ($ instanceof Lt) {
        if (prev instanceof Event2) {
          let name = prev.name;
          let removed$1 = prepend(prev, removed);
          let events$1 = remove_event(events, path, name);
          loop$controlled = controlled;
          loop$path = path;
          loop$mapper = mapper;
          loop$events = events$1;
          loop$old = remaining_old;
          loop$new = new$8;
          loop$added = added;
          loop$removed = removed$1;
        } else {
          let removed$1 = prepend(prev, removed);
          loop$controlled = controlled;
          loop$path = path;
          loop$mapper = mapper;
          loop$events = events;
          loop$old = remaining_old;
          loop$new = new$8;
          loop$added = added;
          loop$removed = removed$1;
        }
      } else if ($ instanceof Eq) {
        if (next instanceof Attribute) {
          if (prev instanceof Attribute) {
            let _block;
            let $1 = next.name;
            if ($1 === "value") {
              _block = controlled || prev.value !== next.value;
            } else if ($1 === "checked") {
              _block = controlled || prev.value !== next.value;
            } else if ($1 === "selected") {
              _block = controlled || prev.value !== next.value;
            } else {
              _block = prev.value !== next.value;
            }
            let has_changes = _block;
            let _block$1;
            if (has_changes) {
              _block$1 = prepend(next, added);
            } else {
              _block$1 = added;
            }
            let added$1 = _block$1;
            loop$controlled = controlled;
            loop$path = path;
            loop$mapper = mapper;
            loop$events = events;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed;
          } else if (prev instanceof Event2) {
            let name = prev.name;
            let added$1 = prepend(next, added);
            let removed$1 = prepend(prev, removed);
            let events$1 = remove_event(events, path, name);
            loop$controlled = controlled;
            loop$path = path;
            loop$mapper = mapper;
            loop$events = events$1;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed$1;
          } else {
            let added$1 = prepend(next, added);
            let removed$1 = prepend(prev, removed);
            loop$controlled = controlled;
            loop$path = path;
            loop$mapper = mapper;
            loop$events = events;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed$1;
          }
        } else if (next instanceof Property) {
          if (prev instanceof Property) {
            let _block;
            let $1 = next.name;
            if ($1 === "scrollLeft") {
              _block = true;
            } else if ($1 === "scrollRight") {
              _block = true;
            } else if ($1 === "value") {
              _block = controlled || !isEqual2(
                prev.value,
                next.value
              );
            } else if ($1 === "checked") {
              _block = controlled || !isEqual2(
                prev.value,
                next.value
              );
            } else if ($1 === "selected") {
              _block = controlled || !isEqual2(
                prev.value,
                next.value
              );
            } else {
              _block = !isEqual2(prev.value, next.value);
            }
            let has_changes = _block;
            let _block$1;
            if (has_changes) {
              _block$1 = prepend(next, added);
            } else {
              _block$1 = added;
            }
            let added$1 = _block$1;
            loop$controlled = controlled;
            loop$path = path;
            loop$mapper = mapper;
            loop$events = events;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed;
          } else if (prev instanceof Event2) {
            let name = prev.name;
            let added$1 = prepend(next, added);
            let removed$1 = prepend(prev, removed);
            let events$1 = remove_event(events, path, name);
            loop$controlled = controlled;
            loop$path = path;
            loop$mapper = mapper;
            loop$events = events$1;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed$1;
          } else {
            let added$1 = prepend(next, added);
            let removed$1 = prepend(prev, removed);
            loop$controlled = controlled;
            loop$path = path;
            loop$mapper = mapper;
            loop$events = events;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed$1;
          }
        } else if (prev instanceof Event2) {
          let name = next.name;
          let handler = next.handler;
          let has_changes = prev.prevent_default.kind !== next.prevent_default.kind || prev.stop_propagation.kind !== next.stop_propagation.kind || prev.immediate !== next.immediate || prev.debounce !== next.debounce || prev.throttle !== next.throttle;
          let _block;
          if (has_changes) {
            _block = prepend(next, added);
          } else {
            _block = added;
          }
          let added$1 = _block;
          let events$1 = add_event(events, mapper, path, name, handler);
          loop$controlled = controlled;
          loop$path = path;
          loop$mapper = mapper;
          loop$events = events$1;
          loop$old = remaining_old;
          loop$new = remaining_new;
          loop$added = added$1;
          loop$removed = removed;
        } else {
          let name = next.name;
          let handler = next.handler;
          let added$1 = prepend(next, added);
          let removed$1 = prepend(prev, removed);
          let events$1 = add_event(events, mapper, path, name, handler);
          loop$controlled = controlled;
          loop$path = path;
          loop$mapper = mapper;
          loop$events = events$1;
          loop$old = remaining_old;
          loop$new = remaining_new;
          loop$added = added$1;
          loop$removed = removed$1;
        }
      } else if (next instanceof Event2) {
        let name = next.name;
        let handler = next.handler;
        let added$1 = prepend(next, added);
        let events$1 = add_event(events, mapper, path, name, handler);
        loop$controlled = controlled;
        loop$path = path;
        loop$mapper = mapper;
        loop$events = events$1;
        loop$old = old;
        loop$new = remaining_new;
        loop$added = added$1;
        loop$removed = removed;
      } else {
        let added$1 = prepend(next, added);
        loop$controlled = controlled;
        loop$path = path;
        loop$mapper = mapper;
        loop$events = events;
        loop$old = old;
        loop$new = remaining_new;
        loop$added = added$1;
        loop$removed = removed;
      }
    }
  }
}
function do_diff(loop$old, loop$old_keyed, loop$new, loop$new_keyed, loop$moved, loop$moved_offset, loop$removed, loop$node_index, loop$patch_index, loop$path, loop$changes, loop$children, loop$mapper, loop$events) {
  while (true) {
    let old = loop$old;
    let old_keyed = loop$old_keyed;
    let new$8 = loop$new;
    let new_keyed = loop$new_keyed;
    let moved = loop$moved;
    let moved_offset = loop$moved_offset;
    let removed = loop$removed;
    let node_index = loop$node_index;
    let patch_index = loop$patch_index;
    let path = loop$path;
    let changes = loop$changes;
    let children = loop$children;
    let mapper = loop$mapper;
    let events = loop$events;
    if (new$8 instanceof Empty) {
      if (old instanceof Empty) {
        return new Diff(
          new Patch(patch_index, removed, changes, children),
          events
        );
      } else {
        let prev = old.head;
        let old$1 = old.tail;
        let _block;
        let $ = prev.key === "" || !has_key2(moved, prev.key);
        if ($) {
          _block = removed + 1;
        } else {
          _block = removed;
        }
        let removed$1 = _block;
        let events$1 = remove_child(events, path, node_index, prev);
        loop$old = old$1;
        loop$old_keyed = old_keyed;
        loop$new = new$8;
        loop$new_keyed = new_keyed;
        loop$moved = moved;
        loop$moved_offset = moved_offset;
        loop$removed = removed$1;
        loop$node_index = node_index;
        loop$patch_index = patch_index;
        loop$path = path;
        loop$changes = changes;
        loop$children = children;
        loop$mapper = mapper;
        loop$events = events$1;
      }
    } else if (old instanceof Empty) {
      let events$1 = add_children(
        events,
        mapper,
        path,
        node_index,
        new$8
      );
      let insert4 = insert3(new$8, node_index - moved_offset);
      let changes$1 = prepend(insert4, changes);
      return new Diff(
        new Patch(patch_index, removed, changes$1, children),
        events$1
      );
    } else {
      let next = new$8.head;
      let prev = old.head;
      if (prev.key !== next.key) {
        let new_remaining = new$8.tail;
        let old_remaining = old.tail;
        let next_did_exist = get(old_keyed, next.key);
        let prev_does_exist = has_key2(new_keyed, prev.key);
        if (next_did_exist instanceof Ok) {
          if (prev_does_exist) {
            let match = next_did_exist[0];
            let $ = has_key2(moved, prev.key);
            if ($) {
              loop$old = old_remaining;
              loop$old_keyed = old_keyed;
              loop$new = new$8;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset - 1;
              loop$removed = removed;
              loop$node_index = node_index;
              loop$patch_index = patch_index;
              loop$path = path;
              loop$changes = changes;
              loop$children = children;
              loop$mapper = mapper;
              loop$events = events;
            } else {
              let before = node_index - moved_offset;
              let changes$1 = prepend(
                move(next.key, before),
                changes
              );
              let moved$1 = insert2(moved, next.key, void 0);
              let moved_offset$1 = moved_offset + 1;
              loop$old = prepend(match, old);
              loop$old_keyed = old_keyed;
              loop$new = new$8;
              loop$new_keyed = new_keyed;
              loop$moved = moved$1;
              loop$moved_offset = moved_offset$1;
              loop$removed = removed;
              loop$node_index = node_index;
              loop$patch_index = patch_index;
              loop$path = path;
              loop$changes = changes$1;
              loop$children = children;
              loop$mapper = mapper;
              loop$events = events;
            }
          } else {
            let index3 = node_index - moved_offset;
            let changes$1 = prepend(remove2(index3), changes);
            let events$1 = remove_child(events, path, node_index, prev);
            let moved_offset$1 = moved_offset - 1;
            loop$old = old_remaining;
            loop$old_keyed = old_keyed;
            loop$new = new$8;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset$1;
            loop$removed = removed;
            loop$node_index = node_index;
            loop$patch_index = patch_index;
            loop$path = path;
            loop$changes = changes$1;
            loop$children = children;
            loop$mapper = mapper;
            loop$events = events$1;
          }
        } else if (prev_does_exist) {
          let before = node_index - moved_offset;
          let events$1 = add_child(
            events,
            mapper,
            path,
            node_index,
            next
          );
          let insert4 = insert3(toList([next]), before);
          let changes$1 = prepend(insert4, changes);
          loop$old = old;
          loop$old_keyed = old_keyed;
          loop$new = new_remaining;
          loop$new_keyed = new_keyed;
          loop$moved = moved;
          loop$moved_offset = moved_offset + 1;
          loop$removed = removed;
          loop$node_index = node_index + 1;
          loop$patch_index = patch_index;
          loop$path = path;
          loop$changes = changes$1;
          loop$children = children;
          loop$mapper = mapper;
          loop$events = events$1;
        } else {
          let change = replace2(node_index - moved_offset, next);
          let _block;
          let _pipe = events;
          let _pipe$1 = remove_child(_pipe, path, node_index, prev);
          _block = add_child(_pipe$1, mapper, path, node_index, next);
          let events$1 = _block;
          loop$old = old_remaining;
          loop$old_keyed = old_keyed;
          loop$new = new_remaining;
          loop$new_keyed = new_keyed;
          loop$moved = moved;
          loop$moved_offset = moved_offset;
          loop$removed = removed;
          loop$node_index = node_index + 1;
          loop$patch_index = patch_index;
          loop$path = path;
          loop$changes = prepend(change, changes);
          loop$children = children;
          loop$mapper = mapper;
          loop$events = events$1;
        }
      } else {
        let $ = old.head;
        if ($ instanceof Fragment) {
          let $1 = new$8.head;
          if ($1 instanceof Fragment) {
            let next$1 = $1;
            let new$1 = new$8.tail;
            let prev$1 = $;
            let old$1 = old.tail;
            let composed_mapper = compose_mapper(mapper, next$1.mapper);
            let child_path = add2(path, node_index, next$1.key);
            let child = do_diff(
              prev$1.children,
              prev$1.keyed_children,
              next$1.children,
              next$1.keyed_children,
              empty2(),
              0,
              0,
              0,
              node_index,
              child_path,
              empty_list,
              empty_list,
              composed_mapper,
              events
            );
            let _block;
            let $2 = child.patch;
            let $3 = $2.children;
            if ($3 instanceof Empty) {
              let $4 = $2.changes;
              if ($4 instanceof Empty) {
                let $5 = $2.removed;
                if ($5 === 0) {
                  _block = children;
                } else {
                  _block = prepend(child.patch, children);
                }
              } else {
                _block = prepend(child.patch, children);
              }
            } else {
              _block = prepend(child.patch, children);
            }
            let children$1 = _block;
            loop$old = old$1;
            loop$old_keyed = old_keyed;
            loop$new = new$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$path = path;
            loop$changes = changes;
            loop$children = children$1;
            loop$mapper = mapper;
            loop$events = child.events;
          } else {
            let next$1 = $1;
            let new_remaining = new$8.tail;
            let prev$1 = $;
            let old_remaining = old.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let _block;
            let _pipe = events;
            let _pipe$1 = remove_child(_pipe, path, node_index, prev$1);
            _block = add_child(
              _pipe$1,
              mapper,
              path,
              node_index,
              next$1
            );
            let events$1 = _block;
            loop$old = old_remaining;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$path = path;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$mapper = mapper;
            loop$events = events$1;
          }
        } else if ($ instanceof Element) {
          let $1 = new$8.head;
          if ($1 instanceof Element) {
            let next$1 = $1;
            let prev$1 = $;
            if (prev$1.namespace === next$1.namespace && prev$1.tag === next$1.tag) {
              let new$1 = new$8.tail;
              let old$1 = old.tail;
              let composed_mapper = compose_mapper(
                mapper,
                next$1.mapper
              );
              let child_path = add2(path, node_index, next$1.key);
              let controlled = is_controlled(
                events,
                next$1.namespace,
                next$1.tag,
                child_path
              );
              let $2 = diff_attributes(
                controlled,
                child_path,
                composed_mapper,
                events,
                prev$1.attributes,
                next$1.attributes,
                empty_list,
                empty_list
              );
              let added_attrs = $2.added;
              let removed_attrs = $2.removed;
              let events$1 = $2.events;
              let _block;
              if (removed_attrs instanceof Empty) {
                if (added_attrs instanceof Empty) {
                  _block = empty_list;
                } else {
                  _block = toList([update(added_attrs, removed_attrs)]);
                }
              } else {
                _block = toList([update(added_attrs, removed_attrs)]);
              }
              let initial_child_changes = _block;
              let child = do_diff(
                prev$1.children,
                prev$1.keyed_children,
                next$1.children,
                next$1.keyed_children,
                empty2(),
                0,
                0,
                0,
                node_index,
                child_path,
                initial_child_changes,
                empty_list,
                composed_mapper,
                events$1
              );
              let _block$1;
              let $3 = child.patch;
              let $4 = $3.children;
              if ($4 instanceof Empty) {
                let $5 = $3.changes;
                if ($5 instanceof Empty) {
                  let $6 = $3.removed;
                  if ($6 === 0) {
                    _block$1 = children;
                  } else {
                    _block$1 = prepend(child.patch, children);
                  }
                } else {
                  _block$1 = prepend(child.patch, children);
                }
              } else {
                _block$1 = prepend(child.patch, children);
              }
              let children$1 = _block$1;
              loop$old = old$1;
              loop$old_keyed = old_keyed;
              loop$new = new$1;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$path = path;
              loop$changes = changes;
              loop$children = children$1;
              loop$mapper = mapper;
              loop$events = child.events;
            } else {
              let next$2 = $1;
              let new_remaining = new$8.tail;
              let prev$2 = $;
              let old_remaining = old.tail;
              let change = replace2(node_index - moved_offset, next$2);
              let _block;
              let _pipe = events;
              let _pipe$1 = remove_child(
                _pipe,
                path,
                node_index,
                prev$2
              );
              _block = add_child(
                _pipe$1,
                mapper,
                path,
                node_index,
                next$2
              );
              let events$1 = _block;
              loop$old = old_remaining;
              loop$old_keyed = old_keyed;
              loop$new = new_remaining;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$path = path;
              loop$changes = prepend(change, changes);
              loop$children = children;
              loop$mapper = mapper;
              loop$events = events$1;
            }
          } else {
            let next$1 = $1;
            let new_remaining = new$8.tail;
            let prev$1 = $;
            let old_remaining = old.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let _block;
            let _pipe = events;
            let _pipe$1 = remove_child(_pipe, path, node_index, prev$1);
            _block = add_child(
              _pipe$1,
              mapper,
              path,
              node_index,
              next$1
            );
            let events$1 = _block;
            loop$old = old_remaining;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$path = path;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$mapper = mapper;
            loop$events = events$1;
          }
        } else if ($ instanceof Text) {
          let $1 = new$8.head;
          if ($1 instanceof Text) {
            let next$1 = $1;
            let prev$1 = $;
            if (prev$1.content === next$1.content) {
              let new$1 = new$8.tail;
              let old$1 = old.tail;
              loop$old = old$1;
              loop$old_keyed = old_keyed;
              loop$new = new$1;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$path = path;
              loop$changes = changes;
              loop$children = children;
              loop$mapper = mapper;
              loop$events = events;
            } else {
              let next$2 = $1;
              let new$1 = new$8.tail;
              let old$1 = old.tail;
              let child = new$5(
                node_index,
                0,
                toList([replace_text(next$2.content)]),
                empty_list
              );
              loop$old = old$1;
              loop$old_keyed = old_keyed;
              loop$new = new$1;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$path = path;
              loop$changes = changes;
              loop$children = prepend(child, children);
              loop$mapper = mapper;
              loop$events = events;
            }
          } else {
            let next$1 = $1;
            let new_remaining = new$8.tail;
            let prev$1 = $;
            let old_remaining = old.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let _block;
            let _pipe = events;
            let _pipe$1 = remove_child(_pipe, path, node_index, prev$1);
            _block = add_child(
              _pipe$1,
              mapper,
              path,
              node_index,
              next$1
            );
            let events$1 = _block;
            loop$old = old_remaining;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$path = path;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$mapper = mapper;
            loop$events = events$1;
          }
        } else {
          let $1 = new$8.head;
          if ($1 instanceof UnsafeInnerHtml) {
            let next$1 = $1;
            let new$1 = new$8.tail;
            let prev$1 = $;
            let old$1 = old.tail;
            let composed_mapper = compose_mapper(mapper, next$1.mapper);
            let child_path = add2(path, node_index, next$1.key);
            let $2 = diff_attributes(
              false,
              child_path,
              composed_mapper,
              events,
              prev$1.attributes,
              next$1.attributes,
              empty_list,
              empty_list
            );
            let added_attrs = $2.added;
            let removed_attrs = $2.removed;
            let events$1 = $2.events;
            let _block;
            if (removed_attrs instanceof Empty) {
              if (added_attrs instanceof Empty) {
                _block = empty_list;
              } else {
                _block = toList([update(added_attrs, removed_attrs)]);
              }
            } else {
              _block = toList([update(added_attrs, removed_attrs)]);
            }
            let child_changes = _block;
            let _block$1;
            let $3 = prev$1.inner_html === next$1.inner_html;
            if ($3) {
              _block$1 = child_changes;
            } else {
              _block$1 = prepend(
                replace_inner_html(next$1.inner_html),
                child_changes
              );
            }
            let child_changes$1 = _block$1;
            let _block$2;
            if (child_changes$1 instanceof Empty) {
              _block$2 = children;
            } else {
              _block$2 = prepend(
                new$5(node_index, 0, child_changes$1, toList([])),
                children
              );
            }
            let children$1 = _block$2;
            loop$old = old$1;
            loop$old_keyed = old_keyed;
            loop$new = new$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$path = path;
            loop$changes = changes;
            loop$children = children$1;
            loop$mapper = mapper;
            loop$events = events$1;
          } else {
            let next$1 = $1;
            let new_remaining = new$8.tail;
            let prev$1 = $;
            let old_remaining = old.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let _block;
            let _pipe = events;
            let _pipe$1 = remove_child(_pipe, path, node_index, prev$1);
            _block = add_child(
              _pipe$1,
              mapper,
              path,
              node_index,
              next$1
            );
            let events$1 = _block;
            loop$old = old_remaining;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$path = path;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$mapper = mapper;
            loop$events = events$1;
          }
        }
      }
    }
  }
}
function diff(events, old, new$8) {
  return do_diff(
    toList([old]),
    empty2(),
    toList([new$8]),
    empty2(),
    empty2(),
    0,
    0,
    0,
    0,
    root2,
    empty_list,
    empty_list,
    identity2,
    tick(events)
  );
}

// build/dev/javascript/lustre/lustre/vdom/reconciler.ffi.mjs
var setTimeout = globalThis.setTimeout;
var clearTimeout = globalThis.clearTimeout;
var createElementNS = (ns, name) => document().createElementNS(ns, name);
var createTextNode = (data) => document().createTextNode(data);
var createDocumentFragment = () => document().createDocumentFragment();
var insertBefore = (parent, node, reference) => parent.insertBefore(node, reference);
var moveBefore = SUPPORTS_MOVE_BEFORE ? (parent, node, reference) => parent.moveBefore(node, reference) : insertBefore;
var removeChild = (parent, child) => parent.removeChild(child);
var getAttribute = (node, name) => node.getAttribute(name);
var setAttribute = (node, name, value) => node.setAttribute(name, value);
var removeAttribute = (node, name) => node.removeAttribute(name);
var addEventListener = (node, name, handler, options) => node.addEventListener(name, handler, options);
var removeEventListener = (node, name, handler) => node.removeEventListener(name, handler);
var setInnerHtml = (node, innerHtml) => node.innerHTML = innerHtml;
var setData = (node, data) => node.data = data;
var meta = Symbol("lustre");
var MetadataNode = class {
  constructor(kind, parent, node, key) {
    this.kind = kind;
    this.key = key;
    this.parent = parent;
    this.children = [];
    this.node = node;
    this.handlers = /* @__PURE__ */ new Map();
    this.throttles = /* @__PURE__ */ new Map();
    this.debouncers = /* @__PURE__ */ new Map();
  }
  get parentNode() {
    return this.kind === fragment_kind ? this.node.parentNode : this.node;
  }
};
var insertMetadataChild = (kind, parent, node, index3, key) => {
  const child = new MetadataNode(kind, parent, node, key);
  node[meta] = child;
  parent?.children.splice(index3, 0, child);
  return child;
};
var getPath = (node) => {
  let path = "";
  for (let current = node[meta]; current.parent; current = current.parent) {
    if (current.key) {
      path = `${separator_element}${current.key}${path}`;
    } else {
      const index3 = current.parent.children.indexOf(current);
      path = `${separator_element}${index3}${path}`;
    }
  }
  return path.slice(1);
};
var Reconciler = class {
  #root = null;
  #dispatch = () => {
  };
  #useServerEvents = false;
  #exposeKeys = false;
  constructor(root3, dispatch, { useServerEvents = false, exposeKeys = false } = {}) {
    this.#root = root3;
    this.#dispatch = dispatch;
    this.#useServerEvents = useServerEvents;
    this.#exposeKeys = exposeKeys;
  }
  mount(vdom) {
    insertMetadataChild(element_kind, null, this.#root, 0, null);
    this.#insertChild(this.#root, null, this.#root[meta], 0, vdom);
  }
  push(patch) {
    this.#stack.push({ node: this.#root[meta], patch });
    this.#reconcile();
  }
  // PATCHING ------------------------------------------------------------------
  #stack = [];
  #reconcile() {
    const stack = this.#stack;
    while (stack.length) {
      const { node, patch } = stack.pop();
      const { children: childNodes } = node;
      const { changes, removed, children: childPatches } = patch;
      iterate(changes, (change) => this.#patch(node, change));
      if (removed) {
        this.#removeChildren(node, childNodes.length - removed, removed);
      }
      iterate(childPatches, (childPatch) => {
        const child = childNodes[childPatch.index | 0];
        this.#stack.push({ node: child, patch: childPatch });
      });
    }
  }
  #patch(node, change) {
    switch (change.kind) {
      case replace_text_kind:
        this.#replaceText(node, change);
        break;
      case replace_inner_html_kind:
        this.#replaceInnerHtml(node, change);
        break;
      case update_kind:
        this.#update(node, change);
        break;
      case move_kind:
        this.#move(node, change);
        break;
      case remove_kind:
        this.#remove(node, change);
        break;
      case replace_kind:
        this.#replace(node, change);
        break;
      case insert_kind:
        this.#insert(node, change);
        break;
    }
  }
  // CHANGES -------------------------------------------------------------------
  #insert(parent, { children, before }) {
    const fragment3 = createDocumentFragment();
    const beforeEl = this.#getReference(parent, before);
    this.#insertChildren(fragment3, null, parent, before | 0, children);
    insertBefore(parent.parentNode, fragment3, beforeEl);
  }
  #replace(parent, { index: index3, with: child }) {
    this.#removeChildren(parent, index3 | 0, 1);
    const beforeEl = this.#getReference(parent, index3);
    this.#insertChild(parent.parentNode, beforeEl, parent, index3 | 0, child);
  }
  #getReference(node, index3) {
    index3 = index3 | 0;
    const { children } = node;
    const childCount = children.length;
    if (index3 < childCount) {
      return children[index3].node;
    }
    let lastChild = children[childCount - 1];
    if (!lastChild && node.kind !== fragment_kind) return null;
    if (!lastChild) lastChild = node;
    while (lastChild.kind === fragment_kind && lastChild.children.length) {
      lastChild = lastChild.children[lastChild.children.length - 1];
    }
    return lastChild.node.nextSibling;
  }
  #move(parent, { key, before }) {
    before = before | 0;
    const { children, parentNode } = parent;
    const beforeEl = children[before].node;
    let prev = children[before];
    for (let i = before + 1; i < children.length; ++i) {
      const next = children[i];
      children[i] = prev;
      prev = next;
      if (next.key === key) {
        children[before] = next;
        break;
      }
    }
    const { kind, node, children: prevChildren } = prev;
    moveBefore(parentNode, node, beforeEl);
    if (kind === fragment_kind) {
      this.#moveChildren(parentNode, prevChildren, beforeEl);
    }
  }
  #moveChildren(domParent, children, beforeEl) {
    for (let i = 0; i < children.length; ++i) {
      const { kind, node, children: nestedChildren } = children[i];
      moveBefore(domParent, node, beforeEl);
      if (kind === fragment_kind) {
        this.#moveChildren(domParent, nestedChildren, beforeEl);
      }
    }
  }
  #remove(parent, { index: index3 }) {
    this.#removeChildren(parent, index3, 1);
  }
  #removeChildren(parent, index3, count) {
    const { children, parentNode } = parent;
    const deleted = children.splice(index3, count);
    for (let i = 0; i < deleted.length; ++i) {
      const { kind, node, children: nestedChildren } = deleted[i];
      removeChild(parentNode, node);
      this.#removeDebouncers(deleted[i]);
      if (kind === fragment_kind) {
        deleted.push(...nestedChildren);
      }
    }
  }
  #removeDebouncers(node) {
    const { debouncers, children } = node;
    for (const { timeout } of debouncers.values()) {
      if (timeout) {
        clearTimeout(timeout);
      }
    }
    debouncers.clear();
    iterate(children, (child) => this.#removeDebouncers(child));
  }
  #update({ node, handlers, throttles, debouncers }, { added, removed }) {
    iterate(removed, ({ name }) => {
      if (handlers.delete(name)) {
        removeEventListener(node, name, handleEvent);
        this.#updateDebounceThrottle(throttles, name, 0);
        this.#updateDebounceThrottle(debouncers, name, 0);
      } else {
        removeAttribute(node, name);
        SYNCED_ATTRIBUTES[name]?.removed?.(node, name);
      }
    });
    iterate(added, (attribute3) => this.#createAttribute(node, attribute3));
  }
  #replaceText({ node }, { content }) {
    setData(node, content ?? "");
  }
  #replaceInnerHtml({ node }, { inner_html }) {
    setInnerHtml(node, inner_html ?? "");
  }
  // INSERT --------------------------------------------------------------------
  #insertChildren(domParent, beforeEl, metaParent, index3, children) {
    iterate(
      children,
      (child) => this.#insertChild(domParent, beforeEl, metaParent, index3++, child)
    );
  }
  #insertChild(domParent, beforeEl, metaParent, index3, vnode) {
    switch (vnode.kind) {
      case element_kind: {
        const node = this.#createElement(metaParent, index3, vnode);
        this.#insertChildren(node, null, node[meta], 0, vnode.children);
        insertBefore(domParent, node, beforeEl);
        break;
      }
      case text_kind: {
        const node = this.#createTextNode(metaParent, index3, vnode);
        insertBefore(domParent, node, beforeEl);
        break;
      }
      case fragment_kind: {
        const head = this.#createTextNode(metaParent, index3, vnode);
        insertBefore(domParent, head, beforeEl);
        this.#insertChildren(
          domParent,
          beforeEl,
          head[meta],
          0,
          vnode.children
        );
        break;
      }
      case unsafe_inner_html_kind: {
        const node = this.#createElement(metaParent, index3, vnode);
        this.#replaceInnerHtml({ node }, vnode);
        insertBefore(domParent, node, beforeEl);
        break;
      }
    }
  }
  #createElement(parent, index3, { kind, key, tag, namespace, attributes }) {
    const node = createElementNS(namespace || NAMESPACE_HTML, tag);
    insertMetadataChild(kind, parent, node, index3, key);
    if (this.#exposeKeys && key) {
      setAttribute(node, "data-lustre-key", key);
    }
    iterate(attributes, (attribute3) => this.#createAttribute(node, attribute3));
    return node;
  }
  #createTextNode(parent, index3, { kind, key, content }) {
    const node = createTextNode(content ?? "");
    insertMetadataChild(kind, parent, node, index3, key);
    return node;
  }
  #createAttribute(node, attribute3) {
    const { debouncers, handlers, throttles } = node[meta];
    const {
      kind,
      name,
      value,
      prevent_default: prevent,
      debounce: debounceDelay,
      throttle: throttleDelay
    } = attribute3;
    switch (kind) {
      case attribute_kind: {
        const valueOrDefault = value ?? "";
        if (name === "virtual:defaultValue") {
          node.defaultValue = valueOrDefault;
          return;
        }
        if (valueOrDefault !== getAttribute(node, name)) {
          setAttribute(node, name, valueOrDefault);
        }
        SYNCED_ATTRIBUTES[name]?.added?.(node, valueOrDefault);
        break;
      }
      case property_kind:
        node[name] = value;
        break;
      case event_kind: {
        if (handlers.has(name)) {
          removeEventListener(node, name, handleEvent);
        }
        const passive = prevent.kind === never_kind;
        addEventListener(node, name, handleEvent, { passive });
        this.#updateDebounceThrottle(throttles, name, throttleDelay);
        this.#updateDebounceThrottle(debouncers, name, debounceDelay);
        handlers.set(name, (event2) => this.#handleEvent(attribute3, event2));
        break;
      }
    }
  }
  #updateDebounceThrottle(map4, name, delay) {
    const debounceOrThrottle = map4.get(name);
    if (delay > 0) {
      if (debounceOrThrottle) {
        debounceOrThrottle.delay = delay;
      } else {
        map4.set(name, { delay });
      }
    } else if (debounceOrThrottle) {
      const { timeout } = debounceOrThrottle;
      if (timeout) {
        clearTimeout(timeout);
      }
      map4.delete(name);
    }
  }
  #handleEvent(attribute3, event2) {
    const { currentTarget, type } = event2;
    const { debouncers, throttles } = currentTarget[meta];
    const path = getPath(currentTarget);
    const {
      prevent_default: prevent,
      stop_propagation: stop,
      include,
      immediate
    } = attribute3;
    if (prevent.kind === always_kind) event2.preventDefault();
    if (stop.kind === always_kind) event2.stopPropagation();
    if (type === "submit") {
      event2.detail ??= {};
      event2.detail.formData = [
        ...new FormData(event2.target, event2.submitter).entries()
      ];
    }
    const data = this.#useServerEvents ? createServerEvent(event2, include ?? []) : event2;
    const throttle = throttles.get(type);
    if (throttle) {
      const now = Date.now();
      const last3 = throttle.last || 0;
      if (now > last3 + throttle.delay) {
        throttle.last = now;
        throttle.lastEvent = event2;
        this.#dispatch(data, path, type, immediate);
      }
    }
    const debounce = debouncers.get(type);
    if (debounce) {
      clearTimeout(debounce.timeout);
      debounce.timeout = setTimeout(() => {
        if (event2 === throttles.get(type)?.lastEvent) return;
        this.#dispatch(data, path, type, immediate);
      }, debounce.delay);
    }
    if (!throttle && !debounce) {
      this.#dispatch(data, path, type, immediate);
    }
  }
};
var iterate = (list4, callback) => {
  if (Array.isArray(list4)) {
    for (let i = 0; i < list4.length; i++) {
      callback(list4[i]);
    }
  } else if (list4) {
    for (list4; list4.head; list4 = list4.tail) {
      callback(list4.head);
    }
  }
};
var handleEvent = (event2) => {
  const { currentTarget, type } = event2;
  const handler = currentTarget[meta].handlers.get(type);
  handler(event2);
};
var createServerEvent = (event2, include = []) => {
  const data = {};
  if (event2.type === "input" || event2.type === "change") {
    include.push("target.value");
  }
  if (event2.type === "submit") {
    include.push("detail.formData");
  }
  for (const property3 of include) {
    const path = property3.split(".");
    for (let i = 0, input = event2, output = data; i < path.length; i++) {
      if (i === path.length - 1) {
        output[path[i]] = input[path[i]];
        break;
      }
      output = output[path[i]] ??= {};
      input = input[path[i]];
    }
  }
  return data;
};
var syncedBooleanAttribute = /* @__NO_SIDE_EFFECTS__ */ (name) => {
  return {
    added(node) {
      node[name] = true;
    },
    removed(node) {
      node[name] = false;
    }
  };
};
var syncedAttribute = /* @__NO_SIDE_EFFECTS__ */ (name) => {
  return {
    added(node, value) {
      node[name] = value;
    }
  };
};
var SYNCED_ATTRIBUTES = {
  checked: /* @__PURE__ */ syncedBooleanAttribute("checked"),
  selected: /* @__PURE__ */ syncedBooleanAttribute("selected"),
  value: /* @__PURE__ */ syncedAttribute("value"),
  autofocus: {
    added(node) {
      queueMicrotask(() => {
        node.focus?.();
      });
    }
  },
  autoplay: {
    added(node) {
      try {
        node.play?.();
      } catch (e) {
        console.error(e);
      }
    }
  }
};

// build/dev/javascript/lustre/lustre/element/keyed.mjs
function do_extract_keyed_children(loop$key_children_pairs, loop$keyed_children, loop$children) {
  while (true) {
    let key_children_pairs = loop$key_children_pairs;
    let keyed_children = loop$keyed_children;
    let children = loop$children;
    if (key_children_pairs instanceof Empty) {
      return [keyed_children, reverse(children)];
    } else {
      let rest = key_children_pairs.tail;
      let key = key_children_pairs.head[0];
      let element$1 = key_children_pairs.head[1];
      let keyed_element = to_keyed(key, element$1);
      let _block;
      if (key === "") {
        _block = keyed_children;
      } else {
        _block = insert2(keyed_children, key, keyed_element);
      }
      let keyed_children$1 = _block;
      let children$1 = prepend(keyed_element, children);
      loop$key_children_pairs = rest;
      loop$keyed_children = keyed_children$1;
      loop$children = children$1;
    }
  }
}
function extract_keyed_children(children) {
  return do_extract_keyed_children(
    children,
    empty2(),
    empty_list
  );
}
function element3(tag, attributes, children) {
  let $ = extract_keyed_children(children);
  let keyed_children = $[0];
  let children$1 = $[1];
  return element(
    "",
    identity2,
    "",
    tag,
    attributes,
    children$1,
    keyed_children,
    false,
    false
  );
}
function namespaced2(namespace, tag, attributes, children) {
  let $ = extract_keyed_children(children);
  let keyed_children = $[0];
  let children$1 = $[1];
  return element(
    "",
    identity2,
    namespace,
    tag,
    attributes,
    children$1,
    keyed_children,
    false,
    false
  );
}
function fragment2(children) {
  let $ = extract_keyed_children(children);
  let keyed_children = $[0];
  let children$1 = $[1];
  return fragment("", identity2, children$1, keyed_children);
}

// build/dev/javascript/lustre/lustre/vdom/virtualise.ffi.mjs
var virtualise = (root3) => {
  const rootMeta = insertMetadataChild(element_kind, null, root3, 0, null);
  let virtualisableRootChildren = 0;
  for (let child = root3.firstChild; child; child = child.nextSibling) {
    if (canVirtualiseNode(child)) virtualisableRootChildren += 1;
  }
  if (virtualisableRootChildren === 0) {
    const placeholder = document().createTextNode("");
    insertMetadataChild(text_kind, rootMeta, placeholder, 0, null);
    root3.replaceChildren(placeholder);
    return none2();
  }
  if (virtualisableRootChildren === 1) {
    const children2 = virtualiseChildNodes(rootMeta, root3);
    return children2.head[1];
  }
  const fragmentHead = document().createTextNode("");
  const fragmentMeta = insertMetadataChild(fragment_kind, rootMeta, fragmentHead, 0, null);
  const children = virtualiseChildNodes(fragmentMeta, root3);
  root3.insertBefore(fragmentHead, root3.firstChild);
  return fragment2(children);
};
var canVirtualiseNode = (node) => {
  switch (node.nodeType) {
    case ELEMENT_NODE:
      return true;
    case TEXT_NODE:
      return !!node.data;
    default:
      return false;
  }
};
var virtualiseNode = (meta2, node, key, index3) => {
  if (!canVirtualiseNode(node)) {
    return null;
  }
  switch (node.nodeType) {
    case ELEMENT_NODE: {
      const childMeta = insertMetadataChild(element_kind, meta2, node, index3, key);
      const tag = node.localName;
      const namespace = node.namespaceURI;
      const isHtmlElement = !namespace || namespace === NAMESPACE_HTML;
      if (isHtmlElement && INPUT_ELEMENTS.includes(tag)) {
        virtualiseInputEvents(tag, node);
      }
      const attributes = virtualiseAttributes(node);
      const children = virtualiseChildNodes(childMeta, node);
      const vnode = isHtmlElement ? element3(tag, attributes, children) : namespaced2(namespace, tag, attributes, children);
      return vnode;
    }
    case TEXT_NODE:
      insertMetadataChild(text_kind, meta2, node, index3, null);
      return text2(node.data);
    default:
      return null;
  }
};
var INPUT_ELEMENTS = ["input", "select", "textarea"];
var virtualiseInputEvents = (tag, node) => {
  const value = node.value;
  const checked = node.checked;
  if (tag === "input" && node.type === "checkbox" && !checked) return;
  if (tag === "input" && node.type === "radio" && !checked) return;
  if (node.type !== "checkbox" && node.type !== "radio" && !value) return;
  queueMicrotask(() => {
    node.value = value;
    node.checked = checked;
    node.dispatchEvent(new Event("input", { bubbles: true }));
    node.dispatchEvent(new Event("change", { bubbles: true }));
    if (document().activeElement !== node) {
      node.dispatchEvent(new Event("blur", { bubbles: true }));
    }
  });
};
var virtualiseChildNodes = (meta2, node) => {
  let children = null;
  let child = node.firstChild;
  let ptr = null;
  let index3 = 0;
  while (child) {
    const key = child.nodeType === ELEMENT_NODE ? child.getAttribute("data-lustre-key") : null;
    if (key != null) {
      child.removeAttribute("data-lustre-key");
    }
    const vnode = virtualiseNode(meta2, child, key, index3);
    const next = child.nextSibling;
    if (vnode) {
      const list_node = new NonEmpty([key ?? "", vnode], null);
      if (ptr) {
        ptr = ptr.tail = list_node;
      } else {
        ptr = children = list_node;
      }
      index3 += 1;
    } else {
      node.removeChild(child);
    }
    child = next;
  }
  if (!ptr) return empty_list;
  ptr.tail = empty_list;
  return children;
};
var virtualiseAttributes = (node) => {
  let index3 = node.attributes.length;
  let attributes = empty_list;
  while (index3-- > 0) {
    const attr = node.attributes[index3];
    if (attr.name === "xmlns") {
      continue;
    }
    attributes = new NonEmpty(virtualiseAttribute(attr), attributes);
  }
  return attributes;
};
var virtualiseAttribute = (attr) => {
  const name = attr.localName;
  const value = attr.value;
  return attribute2(name, value);
};

// build/dev/javascript/lustre/lustre/runtime/client/runtime.ffi.mjs
var is_browser = () => !!document();
var Runtime = class {
  constructor(root3, [model, effects], view2, update3) {
    this.root = root3;
    this.#model = model;
    this.#view = view2;
    this.#update = update3;
    this.root.addEventListener("context-request", (event2) => {
      if (!(event2.context && event2.callback)) return;
      if (!this.#contexts.has(event2.context)) return;
      event2.stopImmediatePropagation();
      const context = this.#contexts.get(event2.context);
      if (event2.subscribe) {
        const unsubscribe = () => {
          context.subscribers = context.subscribers.filter(
            (subscriber) => subscriber !== event2.callback
          );
        };
        context.subscribers.push([event2.callback, unsubscribe]);
        event2.callback(context.value, unsubscribe);
      } else {
        event2.callback(context.value);
      }
    });
    this.#reconciler = new Reconciler(this.root, (event2, path, name) => {
      const [events, result] = handle(this.#events, path, name, event2);
      this.#events = events;
      if (result.isOk()) {
        const handler = result[0];
        if (handler.stop_propagation) event2.stopPropagation();
        if (handler.prevent_default) event2.preventDefault();
        this.dispatch(handler.message, false);
      }
    });
    this.#vdom = virtualise(this.root);
    this.#events = new$3();
    this.#shouldFlush = true;
    this.#tick(effects);
  }
  // PUBLIC API ----------------------------------------------------------------
  root = null;
  dispatch(msg, immediate = false) {
    this.#shouldFlush ||= immediate;
    if (this.#shouldQueue) {
      this.#queue.push(msg);
    } else {
      const [model, effects] = this.#update(this.#model, msg);
      this.#model = model;
      this.#tick(effects);
    }
  }
  emit(event2, data) {
    const target = this.root.host ?? this.root;
    target.dispatchEvent(
      new CustomEvent(event2, {
        detail: data,
        bubbles: true,
        composed: true
      })
    );
  }
  // Provide a context value for any child nodes that request it using the given
  // key. If the key already exists, any existing subscribers will be notified
  // of the change. Otherwise, we store the value and wait for any `context-request`
  // events to come in.
  provide(key, value) {
    if (!this.#contexts.has(key)) {
      this.#contexts.set(key, { value, subscribers: [] });
    } else {
      const context = this.#contexts.get(key);
      context.value = value;
      for (let i = context.subscribers.length - 1; i >= 0; i--) {
        const [subscriber, unsubscribe] = context.subscribers[i];
        if (!subscriber) {
          context.subscribers.splice(i, 1);
          continue;
        }
        subscriber(value, unsubscribe);
      }
    }
  }
  // PRIVATE API ---------------------------------------------------------------
  #model;
  #view;
  #update;
  #vdom;
  #events;
  #reconciler;
  #contexts = /* @__PURE__ */ new Map();
  #shouldQueue = false;
  #queue = [];
  #beforePaint = empty_list;
  #afterPaint = empty_list;
  #renderTimer = null;
  #shouldFlush = false;
  #actions = {
    dispatch: (msg, immediate) => this.dispatch(msg, immediate),
    emit: (event2, data) => this.emit(event2, data),
    select: () => {
    },
    root: () => this.root,
    provide: (key, value) => this.provide(key, value)
  };
  // A `#tick` is where we process effects and trigger any synchronous updates.
  // Once a tick has been processed a render will be scheduled if none is already.
  // p0
  #tick(effects) {
    this.#shouldQueue = true;
    while (true) {
      for (let list4 = effects.synchronous; list4.tail; list4 = list4.tail) {
        list4.head(this.#actions);
      }
      this.#beforePaint = listAppend(this.#beforePaint, effects.before_paint);
      this.#afterPaint = listAppend(this.#afterPaint, effects.after_paint);
      if (!this.#queue.length) break;
      [this.#model, effects] = this.#update(this.#model, this.#queue.shift());
    }
    this.#shouldQueue = false;
    if (this.#shouldFlush) {
      cancelAnimationFrame(this.#renderTimer);
      this.#render();
    } else if (!this.#renderTimer) {
      this.#renderTimer = requestAnimationFrame(() => {
        this.#render();
      });
    }
  }
  #render() {
    this.#shouldFlush = false;
    this.#renderTimer = null;
    const next = this.#view(this.#model);
    const { patch, events } = diff(this.#events, this.#vdom, next);
    this.#events = events;
    this.#vdom = next;
    this.#reconciler.push(patch);
    if (this.#beforePaint instanceof NonEmpty) {
      const effects = makeEffect(this.#beforePaint);
      this.#beforePaint = empty_list;
      queueMicrotask(() => {
        this.#shouldFlush = true;
        this.#tick(effects);
      });
    }
    if (this.#afterPaint instanceof NonEmpty) {
      const effects = makeEffect(this.#afterPaint);
      this.#afterPaint = empty_list;
      requestAnimationFrame(() => {
        this.#shouldFlush = true;
        this.#tick(effects);
      });
    }
  }
};
function makeEffect(synchronous) {
  return {
    synchronous,
    after_paint: empty_list,
    before_paint: empty_list
  };
}
function listAppend(a, b) {
  if (a instanceof Empty) {
    return b;
  } else if (b instanceof Empty) {
    return a;
  } else {
    return append(a, b);
  }
}

// build/dev/javascript/lustre/lustre/runtime/server/runtime.mjs
var EffectDispatchedMessage = class extends CustomType {
  constructor(message) {
    super();
    this.message = message;
  }
};
var EffectEmitEvent = class extends CustomType {
  constructor(name, data) {
    super();
    this.name = name;
    this.data = data;
  }
};
var SystemRequestedShutdown = class extends CustomType {
};

// build/dev/javascript/lustre/lustre/component.mjs
var Config2 = class extends CustomType {
  constructor(open_shadow_root, adopt_styles, delegates_focus, attributes, properties, contexts, is_form_associated, on_form_autofill, on_form_reset, on_form_restore) {
    super();
    this.open_shadow_root = open_shadow_root;
    this.adopt_styles = adopt_styles;
    this.delegates_focus = delegates_focus;
    this.attributes = attributes;
    this.properties = properties;
    this.contexts = contexts;
    this.is_form_associated = is_form_associated;
    this.on_form_autofill = on_form_autofill;
    this.on_form_reset = on_form_reset;
    this.on_form_restore = on_form_restore;
  }
};
function new$6(options) {
  let init2 = new Config2(
    true,
    true,
    false,
    empty_list,
    empty_list,
    empty_list,
    false,
    option_none,
    option_none,
    option_none
  );
  return fold(
    options,
    init2,
    (config, option) => {
      return option.apply(config);
    }
  );
}

// build/dev/javascript/lustre/lustre/runtime/client/spa.ffi.mjs
var Spa = class {
  #runtime;
  constructor(root3, [init2, effects], update3, view2) {
    this.#runtime = new Runtime(root3, [init2, effects], view2, update3);
  }
  send(message) {
    switch (message.constructor) {
      case EffectDispatchedMessage: {
        this.dispatch(message.message, false);
        break;
      }
      case EffectEmitEvent: {
        this.emit(message.name, message.data);
        break;
      }
      case SystemRequestedShutdown:
        break;
    }
  }
  dispatch(msg, immediate) {
    this.#runtime.dispatch(msg, immediate);
  }
  emit(event2, data) {
    this.#runtime.emit(event2, data);
  }
};
var start = ({ init: init2, update: update3, view: view2 }, selector, flags) => {
  if (!is_browser()) return new Error(new NotABrowser());
  const root3 = selector instanceof HTMLElement ? selector : document().querySelector(selector);
  if (!root3) return new Error(new ElementNotFound(selector));
  return new Ok(new Spa(root3, init2(flags), update3, view2));
};

// build/dev/javascript/lustre/lustre.mjs
var App = class extends CustomType {
  constructor(init2, update3, view2, config) {
    super();
    this.init = init2;
    this.update = update3;
    this.view = view2;
    this.config = config;
  }
};
var ElementNotFound = class extends CustomType {
  constructor(selector) {
    super();
    this.selector = selector;
  }
};
var NotABrowser = class extends CustomType {
};
function application(init2, update3, view2) {
  return new App(init2, update3, view2, new$6(empty_list));
}
function start3(app, selector, start_args) {
  return guard(
    !is_browser(),
    new Error(new NotABrowser()),
    () => {
      return start(app, selector, start_args);
    }
  );
}

// build/dev/javascript/editor/action.mjs
var Up = class extends CustomType {
};
var Down = class extends CustomType {
};
var Left = class extends CustomType {
};
var Right = class extends CustomType {
};
var Insert2 = class extends CustomType {
};
var Delete = class extends CustomType {
};
var Run = class extends CustomType {
};
var Modify = class extends CustomType {
};
var Name = class extends CustomType {
};
function binds() {
  let nav = toList([
    ["l", new Down()],
    ["h", new Up()],
    ["k", new Left()],
    ["j", new Right()]
  ]);
  let mod = toList([
    ["f", new Modify()],
    ["a", new Insert2()],
    ["q", new Delete()]
  ]);
  let extra = toList([["enter", new Run()], ["n", new Name()]]);
  return flatten(toList([nav, mod, extra]));
}
function str(action) {
  if (action instanceof Up) {
    return "up";
  } else if (action instanceof Down) {
    return "down";
  } else if (action instanceof Left) {
    return "left";
  } else if (action instanceof Right) {
    return "right";
  } else if (action instanceof Insert2) {
    return "insert";
  } else if (action instanceof Delete) {
    return "delete";
  } else if (action instanceof Run) {
    return "run";
  } else if (action instanceof Modify) {
    return "modify";
  } else {
    return "name";
  }
}

// build/dev/javascript/editor/base.mjs
var Node = class extends CustomType {
  constructor(tag, kids) {
    super();
    this.tag = tag;
    this.kids = kids;
  }
};
var Base = class extends CustomType {
  constructor(terms, names) {
    super();
    this.terms = terms;
    this.names = names;
  }
};
var Zip = class extends CustomType {
  constructor(tag, before, after) {
    super();
    this.tag = tag;
    this.before = before;
    this.after = after;
  }
};
var Nav = class extends CustomType {
  constructor(now, history) {
    super();
    this.now = now;
    this.history = history;
  }
};
function hash(node) {
  return node.tag + join(node.kids, "");
}
function migrate(base, other) {
  let _block;
  let _pipe = base.terms;
  _block = merge(_pipe, other.terms);
  let terms = _block;
  let _block$1;
  let _pipe$1 = base.names;
  _block$1 = merge(_pipe$1, other.names);
  let names = _block$1;
  return new Base(terms, names);
}
function first2(xs) {
  if (xs instanceof Empty) {
    return new Error(void 0);
  } else {
    let first$1 = xs.head;
    let rest = xs.tail;
    return new Ok([first$1, rest]);
  }
}
function last2(xs) {
  let n = length(xs);
  return try$(
    (() => {
      let _pipe = xs;
      return last(_pipe);
    })(),
    (last3) => {
      let init2 = take(xs, n - 1);
      let _pipe = [last3, init2];
      return new Ok(_pipe);
    }
  );
}
function up(nav, base) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let zip2 = _use0[0];
      let rest = _use0[1];
      let id2 = hash(nav.now);
      let _block;
      let _pipe = base.terms;
      _block = insert(_pipe, id2, nav.now);
      let terms = _block;
      let _block$1;
      let _record = base;
      _block$1 = new Base(terms, _record.names);
      let base$1 = _block$1;
      let kids = flatten(
        toList([zip2.before, toList([hash(nav.now)]), zip2.after])
      );
      let now = new Node(zip2.tag, kids);
      let nav$1 = new Nav(now, rest);
      let _pipe$1 = [nav$1, base$1];
      return new Ok(_pipe$1);
    }
  );
}
function down(nav, base) {
  return try$(
    (() => {
      let _pipe = nav.now.kids;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "kids empty");
    })(),
    (_use0) => {
      let first$1 = _use0[0];
      let rest = _use0[1];
      return try$(
        (() => {
          let _pipe = base.terms;
          let _pipe$1 = map_get(_pipe, first$1);
          return replace_error(_pipe$1, "term not found");
        })(),
        (node) => {
          let new$8 = new Zip(nav.now.tag, toList([]), rest);
          let nav$1 = new Nav(node, prepend(new$8, nav.history));
          let _pipe = [nav$1, base];
          return new Ok(_pipe);
        }
      );
    }
  );
}
function left(nav, base) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let rest = _use0[1];
      let tag = _use0[0].tag;
      let before = _use0[0].before;
      let after = _use0[0].after;
      return try$(
        (() => {
          let _pipe = before;
          let _pipe$1 = last2(_pipe);
          return replace_error(_pipe$1, "before empty");
        })(),
        (_use02) => {
          let last$1 = _use02[0];
          let init2 = _use02[1];
          let zip2 = new Zip(tag, init2, prepend(hash(nav.now), after));
          return try$(
            (() => {
              let _pipe = base.terms;
              let _pipe$1 = map_get(_pipe, last$1);
              return replace_error(_pipe$1, "term not found");
            })(),
            (node) => {
              let nav$1 = new Nav(node, prepend(zip2, rest));
              let _pipe = [nav$1, base];
              return new Ok(_pipe);
            }
          );
        }
      );
    }
  );
}
function right(nav, base) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let rest = _use0[1];
      let tag = _use0[0].tag;
      let before = _use0[0].before;
      let after = _use0[0].after;
      return try$(
        (() => {
          let _pipe = after;
          let _pipe$1 = first2(_pipe);
          return replace_error(_pipe$1, "after empty");
        })(),
        (_use02) => {
          let first$1 = _use02[0];
          let tail = _use02[1];
          let zip2 = new Zip(
            tag,
            flatten(toList([before, toList([hash(nav.now)])])),
            tail
          );
          return try$(
            (() => {
              let _pipe = base.terms;
              let _pipe$1 = map_get(_pipe, first$1);
              return replace_error(_pipe$1, "term not found");
            })(),
            (node) => {
              let nav$1 = new Nav(node, prepend(zip2, rest));
              let _pipe = [nav$1, base];
              return new Ok(_pipe);
            }
          );
        }
      );
    }
  );
}
function up_insert(nav, base) {
  let id2 = hash(nav.now);
  let _block;
  let _pipe = base.terms;
  _block = insert(_pipe, id2, nav.now);
  let terms = _block;
  let _block$1;
  let _record = base;
  _block$1 = new Base(terms, _record.names);
  let base$1 = _block$1;
  let _block$2;
  let _record$1 = nav;
  _block$2 = new Nav(new Node("", toList([id2])), _record$1.history);
  let nav$1 = _block$2;
  let _pipe$1 = [nav$1, base$1];
  return new Ok(_pipe$1);
}
function down_insert(nav, base) {
  let zip2 = new Zip(nav.now.tag, nav.now.kids, toList([]));
  let nav$1 = new Nav(new Node("", toList([])), prepend(zip2, nav.history));
  let _pipe = [nav$1, base];
  return new Ok(_pipe);
}
function left_insert(nav, base) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let zip2 = _use0[0];
      let rest = _use0[1];
      let id2 = hash(nav.now);
      let _block;
      let _pipe = base.terms;
      _block = insert(_pipe, id2, nav.now);
      let terms = _block;
      let _block$1;
      let _record = base;
      _block$1 = new Base(terms, _record.names);
      let base$1 = _block$1;
      let _block$2;
      let _pipe$1 = zip2.after;
      _block$2 = prepend2(_pipe$1, id2);
      let after = _block$2;
      let zip$1 = new Zip(zip2.tag, zip2.before, after);
      let nav$1 = new Nav(new Node("", toList([])), prepend(zip$1, rest));
      let _pipe$2 = [nav$1, base$1];
      return new Ok(_pipe$2);
    }
  );
}
function right_insert(nav, base) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let zip2 = _use0[0];
      let rest = _use0[1];
      let id2 = hash(nav.now);
      let _block;
      let _pipe = base.terms;
      _block = insert(_pipe, id2, nav.now);
      let terms = _block;
      let _block$1;
      let _record = base;
      _block$1 = new Base(terms, _record.names);
      let base$1 = _block$1;
      let before = flatten(toList([zip2.before, toList([id2])]));
      let zip$1 = new Zip(zip2.tag, before, zip2.after);
      let nav$1 = new Nav(new Node("", toList([])), prepend(zip$1, rest));
      let _pipe$1 = [nav$1, base$1];
      return new Ok(_pipe$1);
    }
  );
}
function up_delete(nav) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let zip2 = _use0[0];
      let rest = _use0[1];
      let kids = flatten(toList([zip2.before, zip2.after]));
      let _pipe = new Nav(new Node(zip2.tag, kids), rest);
      return new Ok(_pipe);
    }
  );
}
function down_delete(nav) {
  return try$(
    (() => {
      let _pipe = nav.now.kids;
      let _pipe$1 = last2(_pipe);
      return replace_error(_pipe$1, "kids empty");
    })(),
    (_use0) => {
      let init2 = _use0[1];
      let _block;
      let _record = nav.now;
      _block = new Node(_record.tag, init2);
      let now = _block;
      let _block$1;
      let _record$1 = nav;
      _block$1 = new Nav(now, _record$1.history);
      let _pipe = _block$1;
      return new Ok(_pipe);
    }
  );
}
function left_delete(nav) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let zip2 = _use0[0];
      let rest = _use0[1];
      return try$(
        (() => {
          let _pipe = zip2.before;
          let _pipe$1 = last2(_pipe);
          return replace_error(_pipe$1, "before empty");
        })(),
        (_use02) => {
          let init2 = _use02[1];
          let _block;
          let _record = zip2;
          _block = new Zip(_record.tag, init2, _record.after);
          let zip$1 = _block;
          let _block$1;
          let _record$1 = nav;
          _block$1 = new Nav(_record$1.now, prepend(zip$1, rest));
          let _pipe = _block$1;
          return new Ok(_pipe);
        }
      );
    }
  );
}
function right_delete(nav) {
  return try$(
    (() => {
      let _pipe = nav.history;
      let _pipe$1 = first2(_pipe);
      return replace_error(_pipe$1, "history empty");
    })(),
    (_use0) => {
      let zip2 = _use0[0];
      let rest = _use0[1];
      return try$(
        (() => {
          let _pipe = zip2.after;
          let _pipe$1 = first2(_pipe);
          return replace_error(_pipe$1, "before empty");
        })(),
        (_use02) => {
          let tail = _use02[1];
          let _block;
          let _record = zip2;
          _block = new Zip(_record.tag, _record.before, tail);
          let zip$1 = _block;
          let _block$1;
          let _record$1 = nav;
          _block$1 = new Nav(_record$1.now, prepend(zip$1, rest));
          let _pipe = _block$1;
          return new Ok(_pipe);
        }
      );
    }
  );
}

// build/dev/javascript/editor/keyboard.js
function subscribeKeydown(send2) {
  function handler(event2) {
    send2(event2.key);
  }
  window.addEventListener("keydown", handler);
  return function() {
    window.removeEventListener("keydown", handler);
  };
}
function subscribeKeyup(send2) {
  function handler(event2) {
    send2(event2.key);
  }
  window.addEventListener("keyup", handler);
  return function() {
    window.removeEventListener("keyup", handler);
  };
}

// build/dev/javascript/editor/run.mjs
var FILEPATH = "src/run.gleam";
var Id = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Do = class extends CustomType {
  constructor(f, args) {
    super();
    this.f = f;
    this.args = args;
  }
};
var DoR = class extends CustomType {
  constructor(arg, f, args) {
    super();
    this.arg = arg;
    this.f = f;
    this.args = args;
  }
};
var With = class extends CustomType {
  constructor(id2, continue$) {
    super();
    this.id = id2;
    this.continue = continue$;
  }
};
var Pair = class extends CustomType {
  constructor(a, b) {
    super();
    this.a = a;
    this.b = b;
  }
};
var If = class extends CustomType {
  constructor(cases) {
    super();
    this.cases = cases;
  }
};
var Try = class extends CustomType {
  constructor(id2, cases, continue$) {
    super();
    this.id = id2;
    this.cases = cases;
    this.continue = continue$;
  }
};
var Text2 = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Unknown = class extends CustomType {
  constructor($0, $1) {
    super();
    this[0] = $0;
    this[1] = $1;
  }
};
function decode_node(tag, kids) {
  if (kids instanceof Empty) {
    let id$1 = tag;
    return new Id(id$1);
  } else if (tag === ".") {
    let f = kids.head;
    let args = kids.tail;
    return new Do(f, args);
  } else if (tag === ">") {
    let $ = kids.tail;
    if ($ instanceof Empty) {
      return new Unknown(tag, kids);
    } else {
      let arg = kids.head;
      let f = $.head;
      let args = $.tail;
      return new DoR(arg, f, args);
    }
  } else if (tag === ",") {
    let $ = kids.tail;
    if ($ instanceof Empty) {
      return new Unknown(tag, kids);
    } else {
      let $1 = $.tail;
      if ($1 instanceof Empty) {
        let a = kids.head;
        let b = $.head;
        return new Pair(a, b);
      } else {
        return new Unknown(tag, kids);
      }
    }
  } else if (tag === "if") {
    return new If(kids);
  } else if (tag === "try") {
    let id$1 = kids.head;
    let not_id = kids.tail;
    let _block;
    let _pipe = not_id;
    _block = last2(_pipe);
    let $ = _block;
    if (!($ instanceof Ok)) {
      throw makeError(
        "let_assert",
        FILEPATH,
        "run",
        64,
        "decode_node",
        "Pattern match failed, no pattern matched the value.",
        {
          value: $,
          start: 1172,
          end: 1227,
          pattern_start: 1183,
          pattern_end: 1205
        }
      );
    }
    let continue$ = $[0][0];
    let cases = $[0][1];
    return new Try(id$1, cases, continue$);
  } else if (tag === "\\") {
    let _block;
    let _pipe = kids;
    _block = last2(_pipe);
    let $ = _block;
    if (!($ instanceof Ok)) {
      throw makeError(
        "let_assert",
        FILEPATH,
        "run",
        68,
        "decode_node",
        "Pattern match failed, no pattern matched the value.",
        {
          value: $,
          start: 1294,
          end: 1345,
          pattern_start: 1305,
          pattern_end: 1325
        }
      );
    }
    let continue$ = $[0][0];
    let ids = $[0][1];
    return new With(ids, continue$);
  } else if (tag === "text") {
    let $ = kids.tail;
    if ($ instanceof Empty) {
      let x = kids.head;
      return new Text2(x);
    } else {
      return new Unknown(tag, kids);
    }
  } else {
    return new Unknown(tag, kids);
  }
}
function decode2(node) {
  return decode_node(node.tag, node.kids);
}
function encode(element4) {
  if (element4 instanceof Id) {
    let id$1 = element4[0];
    return new Node(id$1, toList([]));
  } else if (element4 instanceof Do) {
    let f = element4.f;
    let args = element4.args;
    return new Node(
      ".",
      (() => {
        let _pipe = args;
        return prepend2(_pipe, f);
      })()
    );
  } else if (element4 instanceof DoR) {
    let arg = element4.arg;
    let f = element4.f;
    let args = element4.args;
    return new Node(
      ">",
      (() => {
        let _pipe = args;
        let _pipe$1 = prepend2(_pipe, f);
        return prepend2(_pipe$1, arg);
      })()
    );
  } else if (element4 instanceof With) {
    let ids = element4.id;
    let continue$ = element4.continue;
    return new Node("\\", flatten(toList([ids, toList([continue$])])));
  } else if (element4 instanceof Pair) {
    let a = element4.a;
    let b = element4.b;
    return new Node(",", toList([a, b]));
  } else if (element4 instanceof If) {
    let cases = element4.cases;
    return new Node("if", cases);
  } else if (element4 instanceof Try) {
    let id$1 = element4.id;
    let cases = element4.cases;
    let continue$ = element4.continue;
    return new Node(
      "try",
      flatten(toList([toList([id$1]), cases, toList([continue$])]))
    );
  } else if (element4 instanceof Text2) {
    let x = element4[0];
    return new Node("text", toList([x]));
  } else {
    let tag$1 = element4[0];
    let kids = element4[1];
    return new Node(tag$1, kids);
  }
}
function fold_base(xs, f, base, ctx) {
  let step = (acc, x) => {
    let xs$1 = acc[0];
    let base$1 = acc[1];
    return try$(
      f(x, base$1, ctx),
      (_use0) => {
        let x$1 = _use0[0];
        let base$2 = _use0[1];
        let _pipe = [
          (() => {
            let _pipe2 = xs$1;
            return prepend2(_pipe2, x$1);
          })(),
          base$2
        ];
        return new Ok(_pipe);
      }
    );
  };
  return try$(
    (() => {
      let _pipe = xs;
      return try_fold(_pipe, [toList([]), base], step);
    })(),
    (_use0) => {
      let xs$1 = _use0[0];
      let base$1 = _use0[1];
      let _pipe = [
        (() => {
          let _pipe2 = xs$1;
          return reverse(_pipe2);
        })(),
        base$1
      ];
      return new Ok(_pipe);
    }
  );
}
function default_ctx() {
  let xs = toList([
    [
      "no",
      (() => {
        let _pipe = new Id("0");
        return encode(_pipe);
      })()
    ],
    [
      "ok",
      (() => {
        let _pipe = new Id("1");
        return encode(_pipe);
      })()
    ]
  ]);
  return from_list(xs);
}
function id(x) {
  let $ = decode2(x);
  if ($ instanceof Id) {
    let x$1 = $[0];
    return new Ok(x$1);
  } else {
    return new Error("id");
  }
}
function i64(x) {
  return try$(
    (() => {
      let _pipe = x;
      return id(_pipe);
    })(),
    (x2) => {
      let _pipe = parse_int(x2);
      return replace_error(_pipe, "i64");
    }
  );
}
function pair(x) {
  let $ = decode2(x);
  if ($ instanceof Pair) {
    let a = $.a;
    let b = $.b;
    return new Ok([a, b]);
  } else {
    return new Error("pair");
  }
}
function run2(hash2, base, ctx) {
  return try$(
    (() => {
      let _pipe = base.terms;
      let _pipe$1 = map_get(_pipe, hash2);
      return replace_error(_pipe$1, "run: miss: " + hash2);
    })(),
    (node) => {
      return run_node(node, base, ctx);
    }
  );
}
function run_node(node, base, ctx) {
  return try$(
    (() => {
      let $ = decode2(node);
      if ($ instanceof Id) {
        let id$1 = $[0];
        let _block;
        let _pipe = ctx;
        let _pipe$1 = map_get(_pipe, id$1);
        _block = unwrap(_pipe$1, node);
        let node$1 = _block;
        let _pipe$2 = [node$1, base];
        return new Ok(_pipe$2);
      } else if ($ instanceof Do) {
        let f = $.f;
        let args = $.args;
        return try$(
          (() => {
            let _pipe = f;
            return run2(_pipe, base, ctx);
          })(),
          (_use0) => {
            let f$1 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = args;
                return fold_base(_pipe, run2, base$1, ctx);
              })(),
              (_use02) => {
                let args$1 = _use02[0];
                let base$2 = _use02[1];
                return run_reduce(f$1, args$1, base$2, ctx);
              }
            );
          }
        );
      } else if ($ instanceof DoR) {
        let arg = $.arg;
        let f = $.f;
        let args = $.args;
        return try$(
          (() => {
            let _pipe = f;
            return run2(_pipe, base, ctx);
          })(),
          (_use0) => {
            let f$1 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = args;
                let _pipe$1 = prepend2(_pipe, arg);
                return fold_base(_pipe$1, run2, base$1, ctx);
              })(),
              (_use02) => {
                let args$1 = _use02[0];
                let base$2 = _use02[1];
                return run_reduce(f$1, args$1, base$2, ctx);
              }
            );
          }
        );
      } else if ($ instanceof With) {
        let ids = $.id;
        let continue$ = $.continue;
        return try$(
          (() => {
            let _pipe = ids;
            return fold_base(_pipe, run2, base, ctx);
          })(),
          (_use0) => {
            let ids$1 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = ids$1;
                return try_map(_pipe, id);
              })(),
              (ids2) => {
                let _block;
                let _pipe = ctx;
                _block = drop(_pipe, ids2);
                let ctx$1 = _block;
                return try$(
                  (() => {
                    let _pipe$1 = continue$;
                    return run2(_pipe$1, base$1, ctx$1);
                  })(),
                  (_use02) => {
                    let continue$1 = _use02[0];
                    let base$2 = _use02[1];
                    let _block$1;
                    let _pipe$1 = new With(ids2, hash(continue$1));
                    _block$1 = encode(_pipe$1);
                    let node$1 = _block$1;
                    let _pipe$2 = [node$1, base$2];
                    return new Ok(_pipe$2);
                  }
                );
              }
            );
          }
        );
      } else if ($ instanceof Pair) {
        let a = $.a;
        let b = $.b;
        return try$(
          (() => {
            let _pipe = a;
            return run2(_pipe, base, ctx);
          })(),
          (_use0) => {
            let a$1 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = b;
                return run2(_pipe, base$1, ctx);
              })(),
              (_use02) => {
                let b$1 = _use02[0];
                let base$2 = _use02[1];
                let _block;
                let _pipe = new Pair(hash(a$1), hash(b$1));
                _block = encode(_pipe);
                let node$1 = _block;
                let _pipe$1 = [node$1, base$2];
                return new Ok(_pipe$1);
              }
            );
          }
        );
      } else if ($ instanceof If) {
        let cases = $.cases;
        return try$(
          (() => {
            let _pipe = cases;
            return fold_base(_pipe, run2, base, ctx);
          })(),
          (_use0) => {
            let cases$1 = _use0[0];
            let base$1 = _use0[1];
            let _block;
            let _pipe = new If(
              (() => {
                let _pipe2 = cases$1;
                return map(_pipe2, hash);
              })()
            );
            _block = encode(_pipe);
            let node$1 = _block;
            let _pipe$1 = [node$1, base$1];
            return new Ok(_pipe$1);
          }
        );
      } else if ($ instanceof Try) {
        let id$1 = $.id;
        let cases = $.cases;
        let continue$ = $.continue;
        return try$(
          run2(id$1, base, ctx),
          (_use0) => {
            let id$2 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = cases;
                return fold_base(_pipe, run2, base$1, ctx);
              })(),
              (_use02) => {
                let cases$1 = _use02[0];
                let base$2 = _use02[1];
                return try$(
                  run2(continue$, base$2, ctx),
                  (_use03) => {
                    let continue$1 = _use03[0];
                    let base$3 = _use03[1];
                    let _block;
                    let _pipe = new Try(
                      (() => {
                        let _pipe2 = id$2;
                        return hash(_pipe2);
                      })(),
                      (() => {
                        let _pipe2 = cases$1;
                        return map(_pipe2, hash);
                      })(),
                      (() => {
                        let _pipe2 = continue$1;
                        return hash(_pipe2);
                      })()
                    );
                    _block = encode(_pipe);
                    let node$1 = _block;
                    let _pipe$1 = [node$1, base$3];
                    return new Ok(_pipe$1);
                  }
                );
              }
            );
          }
        );
      } else if ($ instanceof Text2) {
        let x = $[0];
        return try$(
          (() => {
            let _pipe = x;
            return run2(_pipe, base, ctx);
          })(),
          (_use0) => {
            let x$1 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = x$1;
                return id(_pipe);
              })(),
              (x2) => {
                let _block;
                let _pipe = new Text2(x2);
                _block = encode(_pipe);
                let node$1 = _block;
                let _pipe$1 = [node$1, base$1];
                return new Ok(_pipe$1);
              }
            );
          }
        );
      } else {
        return new Error("unknown");
      }
    })(),
    (_use0) => {
      let node$1 = _use0[0];
      let base$1 = _use0[1];
      let _block;
      let _pipe = base$1.terms;
      _block = insert(_pipe, hash(node$1), node$1);
      let terms = _block;
      let _block$1;
      let _record = base$1;
      _block$1 = new Base(terms, _record.names);
      let base$2 = _block$1;
      let _pipe$1 = [node$1, base$2];
      return new Ok(_pipe$1);
    }
  );
}
function run_reduce(f, xs, base, ctx) {
  let $ = decode2(f);
  if ($ instanceof Id) {
    let $1 = $[0];
    if ($1 === "+") {
      if (xs instanceof Empty) {
        let _block;
        let _pipe = new Do(
          (() => {
            let _pipe2 = f;
            return hash(_pipe2);
          })(),
          (() => {
            let _pipe2 = xs;
            return map(_pipe2, hash);
          })()
        );
        _block = encode(_pipe);
        let node = _block;
        let _pipe$1 = [node, base];
        return new Ok(_pipe$1);
      } else {
        let $2 = xs.tail;
        if ($2 instanceof Empty) {
          let _block;
          let _pipe = new Do(
            (() => {
              let _pipe2 = f;
              return hash(_pipe2);
            })(),
            (() => {
              let _pipe2 = xs;
              return map(_pipe2, hash);
            })()
          );
          _block = encode(_pipe);
          let node = _block;
          let _pipe$1 = [node, base];
          return new Ok(_pipe$1);
        } else {
          let $3 = $2.tail;
          if ($3 instanceof Empty) {
            let a = xs.head;
            let b = $2.head;
            return try$(
              i64(a),
              (a2) => {
                return try$(
                  i64(b),
                  (b2) => {
                    let _block;
                    let _pipe = new Id(to_string(a2 + b2));
                    _block = encode(_pipe);
                    let node = _block;
                    let _pipe$1 = [node, base];
                    return new Ok(_pipe$1);
                  }
                );
              }
            );
          } else {
            let _block;
            let _pipe = new Do(
              (() => {
                let _pipe2 = f;
                return hash(_pipe2);
              })(),
              (() => {
                let _pipe2 = xs;
                return map(_pipe2, hash);
              })()
            );
            _block = encode(_pipe);
            let node = _block;
            let _pipe$1 = [node, base];
            return new Ok(_pipe$1);
          }
        }
      }
    } else if ($1 === "*") {
      if (xs instanceof Empty) {
        let _block;
        let _pipe = new Do(
          (() => {
            let _pipe2 = f;
            return hash(_pipe2);
          })(),
          (() => {
            let _pipe2 = xs;
            return map(_pipe2, hash);
          })()
        );
        _block = encode(_pipe);
        let node = _block;
        let _pipe$1 = [node, base];
        return new Ok(_pipe$1);
      } else {
        let $2 = xs.tail;
        if ($2 instanceof Empty) {
          let _block;
          let _pipe = new Do(
            (() => {
              let _pipe2 = f;
              return hash(_pipe2);
            })(),
            (() => {
              let _pipe2 = xs;
              return map(_pipe2, hash);
            })()
          );
          _block = encode(_pipe);
          let node = _block;
          let _pipe$1 = [node, base];
          return new Ok(_pipe$1);
        } else {
          let $3 = $2.tail;
          if ($3 instanceof Empty) {
            let a = xs.head;
            let b = $2.head;
            return try$(
              i64(a),
              (a2) => {
                return try$(
                  i64(b),
                  (b2) => {
                    let _block;
                    let _pipe = new Id(to_string(a2 * b2));
                    _block = encode(_pipe);
                    let node = _block;
                    let _pipe$1 = [node, base];
                    return new Ok(_pipe$1);
                  }
                );
              }
            );
          } else {
            let _block;
            let _pipe = new Do(
              (() => {
                let _pipe2 = f;
                return hash(_pipe2);
              })(),
              (() => {
                let _pipe2 = xs;
                return map(_pipe2, hash);
              })()
            );
            _block = encode(_pipe);
            let node = _block;
            let _pipe$1 = [node, base];
            return new Ok(_pipe$1);
          }
        }
      }
    } else if ($1 === "no") {
      if (xs instanceof Empty) {
        let _block;
        let _pipe = new Do(
          (() => {
            let _pipe2 = f;
            return hash(_pipe2);
          })(),
          (() => {
            let _pipe2 = xs;
            return map(_pipe2, hash);
          })()
        );
        _block = encode(_pipe);
        let node = _block;
        let _pipe$1 = [node, base];
        return new Ok(_pipe$1);
      } else {
        let $2 = xs.tail;
        if ($2 instanceof Empty) {
          let x = xs.head;
          let _block;
          let _pipe = new Id("0");
          _block = encode(_pipe);
          let zero = _block;
          let _block$1;
          let _pipe$1 = base.terms;
          _block$1 = insert(_pipe$1, hash(zero), zero);
          let terms = _block$1;
          let _block$2;
          let _record = base;
          _block$2 = new Base(terms, _record.names);
          let base$1 = _block$2;
          let _block$3;
          let _pipe$2 = new Pair(hash(zero), hash(x));
          _block$3 = encode(_pipe$2);
          let node = _block$3;
          let _pipe$3 = [node, base$1];
          return new Ok(_pipe$3);
        } else {
          let _block;
          let _pipe = new Do(
            (() => {
              let _pipe2 = f;
              return hash(_pipe2);
            })(),
            (() => {
              let _pipe2 = xs;
              return map(_pipe2, hash);
            })()
          );
          _block = encode(_pipe);
          let node = _block;
          let _pipe$1 = [node, base];
          return new Ok(_pipe$1);
        }
      }
    } else if ($1 === "ok") {
      if (xs instanceof Empty) {
        let _block;
        let _pipe = new Do(
          (() => {
            let _pipe2 = f;
            return hash(_pipe2);
          })(),
          (() => {
            let _pipe2 = xs;
            return map(_pipe2, hash);
          })()
        );
        _block = encode(_pipe);
        let node = _block;
        let _pipe$1 = [node, base];
        return new Ok(_pipe$1);
      } else {
        let $2 = xs.tail;
        if ($2 instanceof Empty) {
          let x = xs.head;
          let _block;
          let _pipe = new Id("1");
          _block = encode(_pipe);
          let one = _block;
          let _block$1;
          let _pipe$1 = base.terms;
          _block$1 = insert(_pipe$1, hash(one), one);
          let terms = _block$1;
          let _block$2;
          let _record = base;
          _block$2 = new Base(terms, _record.names);
          let base$1 = _block$2;
          let _block$3;
          let _pipe$2 = new Pair(hash(one), hash(x));
          _block$3 = encode(_pipe$2);
          let node = _block$3;
          let _pipe$3 = [node, base$1];
          return new Ok(_pipe$3);
        } else {
          let _block;
          let _pipe = new Do(
            (() => {
              let _pipe2 = f;
              return hash(_pipe2);
            })(),
            (() => {
              let _pipe2 = xs;
              return map(_pipe2, hash);
            })()
          );
          _block = encode(_pipe);
          let node = _block;
          let _pipe$1 = [node, base];
          return new Ok(_pipe$1);
        }
      }
    } else {
      let _block;
      let _pipe = new Do(
        (() => {
          let _pipe2 = f;
          return hash(_pipe2);
        })(),
        (() => {
          let _pipe2 = xs;
          return map(_pipe2, hash);
        })()
      );
      _block = encode(_pipe);
      let node = _block;
      let _pipe$1 = [node, base];
      return new Ok(_pipe$1);
    }
  } else if ($ instanceof With) {
    let ids = $.id;
    let continue$ = $.continue;
    return try$(
      (() => {
        let _pipe = ids;
        return fold_base(_pipe, run2, base, ctx);
      })(),
      (_use0) => {
        let ids$1 = _use0[0];
        let base$1 = _use0[1];
        return try$(
          (() => {
            let _pipe = ids$1;
            return try_map(_pipe, id);
          })(),
          (ids2) => {
            let _block;
            let _pipe = zip(ids2, xs);
            _block = fold(
              _pipe,
              ctx,
              (ctx2, pair2) => {
                let id$1 = pair2[0];
                let x = pair2[1];
                let _pipe$1 = ctx2;
                return insert(_pipe$1, id$1, x);
              }
            );
            let new_ctx = _block;
            return run2(continue$, base$1, new_ctx);
          }
        );
      }
    );
  } else if ($ instanceof If) {
    if (xs instanceof Empty) {
      let _block;
      let _pipe = new Do(
        (() => {
          let _pipe2 = f;
          return hash(_pipe2);
        })(),
        (() => {
          let _pipe2 = xs;
          return map(_pipe2, hash);
        })()
      );
      _block = encode(_pipe);
      let node = _block;
      let _pipe$1 = [node, base];
      return new Ok(_pipe$1);
    } else {
      let $1 = xs.tail;
      if ($1 instanceof Empty) {
        let cases = $.cases;
        let x = xs.head;
        return try$(
          (() => {
            let _pipe = cases;
            return fold_base(_pipe, run2, base, ctx);
          })(),
          (_use0) => {
            let cases$1 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = cases$1;
                return try_map(_pipe, pair);
              })(),
              (cases2) => {
                return try$(
                  run_node(x, base$1, ctx),
                  (_use02) => {
                    let x$1 = _use02[0];
                    let base$2 = _use02[1];
                    return try$(
                      pair(x$1),
                      (_use03) => {
                        let tag$1 = _use03[0];
                        let value = _use03[1];
                        return try$(
                          (() => {
                            let _pipe = cases2;
                            let _pipe$1 = key_find(_pipe, tag$1);
                            return replace_error(_pipe$1, "case");
                          })(),
                          (f2) => {
                            return try$(
                              run2(f2, base$2, ctx),
                              (_use04) => {
                                let f$1 = _use04[0];
                                let base$3 = _use04[1];
                                return try$(
                                  run2(value, base$3, ctx),
                                  (_use05) => {
                                    let value$1 = _use05[0];
                                    let base$4 = _use05[1];
                                    return run_reduce(
                                      f$1,
                                      toList([value$1]),
                                      base$4,
                                      ctx
                                    );
                                  }
                                );
                              }
                            );
                          }
                        );
                      }
                    );
                  }
                );
              }
            );
          }
        );
      } else {
        let _block;
        let _pipe = new Do(
          (() => {
            let _pipe2 = f;
            return hash(_pipe2);
          })(),
          (() => {
            let _pipe2 = xs;
            return map(_pipe2, hash);
          })()
        );
        _block = encode(_pipe);
        let node = _block;
        let _pipe$1 = [node, base];
        return new Ok(_pipe$1);
      }
    }
  } else if ($ instanceof Try) {
    if (xs instanceof Empty) {
      let _block;
      let _pipe = new Do(
        (() => {
          let _pipe2 = f;
          return hash(_pipe2);
        })(),
        (() => {
          let _pipe2 = xs;
          return map(_pipe2, hash);
        })()
      );
      _block = encode(_pipe);
      let node = _block;
      let _pipe$1 = [node, base];
      return new Ok(_pipe$1);
    } else {
      let $1 = xs.tail;
      if ($1 instanceof Empty) {
        let id$1 = $.id;
        let cases = $.cases;
        let continue$ = $.continue;
        let x = xs.head;
        return try$(
          (() => {
            let _pipe = cases;
            return fold_base(_pipe, run2, base, ctx);
          })(),
          (_use0) => {
            let cases$1 = _use0[0];
            let base$1 = _use0[1];
            return try$(
              (() => {
                let _pipe = cases$1;
                return try_map(_pipe, pair);
              })(),
              (cases2) => {
                return try$(
                  run_node(x, base$1, ctx),
                  (_use02) => {
                    let x$1 = _use02[0];
                    let base$2 = _use02[1];
                    return try$(
                      pair(x$1),
                      (_use03) => {
                        let tag$1 = _use03[0];
                        let value = _use03[1];
                        let _block;
                        let $2 = (() => {
                          let _pipe = cases2;
                          return key_find(_pipe, tag$1);
                        })();
                        if ($2 instanceof Ok) {
                          let f$1 = $2[0];
                          _block = run2(f$1, base$2, ctx);
                        } else {
                          let _block$1;
                          let _pipe = new With(toList([id$1]), continue$);
                          _block$1 = encode(_pipe);
                          let f$1 = _block$1;
                          _block = new Ok([f$1, base$2]);
                        }
                        let try$2 = _block;
                        return try$(
                          try$2,
                          (_use04) => {
                            let f$1 = _use04[0];
                            let base$3 = _use04[1];
                            return try$(
                              run2(value, base$3, ctx),
                              (_use05) => {
                                let value$1 = _use05[0];
                                let base$4 = _use05[1];
                                return run_reduce(
                                  f$1,
                                  toList([value$1]),
                                  base$4,
                                  ctx
                                );
                              }
                            );
                          }
                        );
                      }
                    );
                  }
                );
              }
            );
          }
        );
      } else {
        let _block;
        let _pipe = new Do(
          (() => {
            let _pipe2 = f;
            return hash(_pipe2);
          })(),
          (() => {
            let _pipe2 = xs;
            return map(_pipe2, hash);
          })()
        );
        _block = encode(_pipe);
        let node = _block;
        let _pipe$1 = [node, base];
        return new Ok(_pipe$1);
      }
    }
  } else {
    let _block;
    let _pipe = new Do(
      (() => {
        let _pipe2 = f;
        return hash(_pipe2);
      })(),
      (() => {
        let _pipe2 = xs;
        return map(_pipe2, hash);
      })()
    );
    _block = encode(_pipe);
    let node = _block;
    let _pipe$1 = [node, base];
    return new Ok(_pipe$1);
  }
}

// build/dev/javascript/editor/sample.mjs
function el(el2) {
  let _block;
  if (el2 instanceof Id) {
    let id2 = el2[0];
    let _pipe = new Id(id2);
    _block = encode(_pipe);
  } else if (el2 instanceof Do) {
    let f = el2.f;
    let args = el2.args;
    let _block$1;
    let _pipe = f;
    _block$1 = first(_pipe);
    let f$1 = _block$1;
    let _block$2;
    let _pipe$1 = args;
    _block$2 = map(_pipe$1, first);
    let args$1 = _block$2;
    let _pipe$2 = new Do(f$1, args$1);
    _block = encode(_pipe$2);
  } else if (el2 instanceof DoR) {
    let arg = el2.arg;
    let f = el2.f;
    let args = el2.args;
    let _block$1;
    let _pipe = arg;
    _block$1 = first(_pipe);
    let arg$1 = _block$1;
    let _block$2;
    let _pipe$1 = f;
    _block$2 = first(_pipe$1);
    let f$1 = _block$2;
    let _block$3;
    let _pipe$2 = args;
    _block$3 = map(_pipe$2, first);
    let args$1 = _block$3;
    let _pipe$3 = new DoR(arg$1, f$1, args$1);
    _block = encode(_pipe$3);
  } else if (el2 instanceof With) {
    let ids = el2.id;
    let continue$ = el2.continue;
    let _block$1;
    let _pipe = ids;
    _block$1 = map(_pipe, first);
    let ids$1 = _block$1;
    let _block$2;
    let _pipe$1 = continue$;
    _block$2 = first(_pipe$1);
    let continue$1 = _block$2;
    let _pipe$2 = new With(ids$1, continue$1);
    _block = encode(_pipe$2);
  } else if (el2 instanceof Pair) {
    let a = el2.a;
    let b = el2.b;
    let _block$1;
    let _pipe = a;
    _block$1 = first(_pipe);
    let a$1 = _block$1;
    let _block$2;
    let _pipe$1 = b;
    _block$2 = first(_pipe$1);
    let b$1 = _block$2;
    let _pipe$2 = new Pair(a$1, b$1);
    _block = encode(_pipe$2);
  } else if (el2 instanceof If) {
    let cases = el2.cases;
    let _block$1;
    let _pipe = cases;
    _block$1 = map(_pipe, first);
    let cases$1 = _block$1;
    let _pipe$1 = new If(cases$1);
    _block = encode(_pipe$1);
  } else if (el2 instanceof Try) {
    let id2 = el2.id;
    let cases = el2.cases;
    let continue$ = el2.continue;
    let _block$1;
    let _pipe = id2;
    _block$1 = first(_pipe);
    let id$1 = _block$1;
    let _block$2;
    let _pipe$1 = cases;
    _block$2 = map(_pipe$1, first);
    let cases$1 = _block$2;
    let _block$3;
    let _pipe$2 = continue$;
    _block$3 = first(_pipe$2);
    let continue$1 = _block$3;
    let _pipe$3 = new Try(id$1, cases$1, continue$1);
    _block = encode(_pipe$3);
  } else if (el2 instanceof Text2) {
    let x = el2[0];
    let _block$1;
    let _pipe = x;
    _block$1 = first(_pipe);
    let x$1 = _block$1;
    let _pipe$1 = new Text2(x$1);
    _block = encode(_pipe$1);
  } else {
    let tag = el2[0];
    let kids = el2[1];
    let _block$1;
    let _pipe = kids;
    _block$1 = map(_pipe, first);
    let kids$1 = _block$1;
    _block = new Node(tag, kids$1);
  }
  let node = _block;
  return [hash(node), node];
}
function new$7(final, terms, names) {
  let _block;
  let _pipe = names;
  _block = map(
    _pipe,
    (_capture) => {
      return map_first(_capture, first);
    }
  );
  let names$1 = _block;
  let base = new Base(from_list(terms), from_list(names$1));
  return [base, final];
}
function default_base() {
  let _block;
  let _pipe = new Id("0");
  _block = el(_pipe);
  let zero = _block;
  let _block$1;
  let _pipe$1 = new Id("1");
  _block$1 = el(_pipe$1);
  let one = _block$1;
  let _block$2;
  let _pipe$2 = new Id("x");
  _block$2 = el(_pipe$2);
  let x = _block$2;
  let _block$3;
  let _pipe$3 = new Id("tag");
  _block$3 = el(_pipe$3);
  let tag = _block$3;
  let _block$4;
  let _pipe$4 = new Pair(tag, x);
  _block$4 = el(_pipe$4);
  let wrap = _block$4;
  let _block$5;
  let _pipe$5 = new With(toList([x]), wrap);
  _block$5 = el(_pipe$5);
  let abstract_x = _block$5;
  let _block$6;
  let _pipe$6 = new With(toList([tag]), abstract_x);
  _block$6 = el(_pipe$6);
  let abstract_tag = _block$6;
  let terms = toList([zero, one, x, tag, wrap, abstract_x, abstract_tag]);
  let names = toList([[zero, "no"], [one, "ok"], [abstract_tag, "#"]]);
  return new$7(abstract_tag, terms, names);
}
function not() {
  let $ = default_base();
  let default_base$1 = $[0];
  let tag = $[1];
  let _block;
  let _pipe = new Id("no");
  _block = el(_pipe);
  let no = _block;
  let _block$1;
  let _pipe$1 = new Id("ok");
  _block$1 = el(_pipe$1);
  let ok = _block$1;
  let _block$2;
  let _pipe$2 = new Do(tag, toList([no]));
  _block$2 = el(_pipe$2);
  let tagno = _block$2;
  let _block$3;
  let _pipe$3 = new Do(tag, toList([ok]));
  _block$3 = el(_pipe$3);
  let tagok = _block$3;
  let _block$4;
  let _pipe$4 = new Pair(ok, tagno);
  _block$4 = el(_pipe$4);
  let case_ok = _block$4;
  let _block$5;
  let _pipe$5 = new Pair(no, tagok);
  _block$5 = el(_pipe$5);
  let case_no = _block$5;
  let _block$6;
  let _pipe$6 = new If(toList([case_ok, case_no]));
  _block$6 = el(_pipe$6);
  let match = _block$6;
  let terms = toList([no, ok, tagno, tagok, case_ok, case_no, match]);
  let $1 = new$7(match, terms, toList([]));
  let base = $1[0];
  let _block$7;
  let _pipe$7 = base;
  _block$7 = migrate(_pipe$7, default_base$1);
  let base$1 = _block$7;
  return [base$1, match];
}
function not_run() {
  let $ = not();
  let not_base = $[0];
  let not$1 = $[1];
  let $1 = default_base();
  let default_base$1 = $1[0];
  let tag = $1[1];
  let _block;
  let _pipe = new Id("ok");
  _block = el(_pipe);
  let ok = _block;
  let _block$1;
  let _pipe$1 = new Id("69");
  _block$1 = el(_pipe$1);
  let magic = _block$1;
  let _block$2;
  let _pipe$2 = new Do(tag, toList([ok]));
  _block$2 = el(_pipe$2);
  let tagok = _block$2;
  let _block$3;
  let _pipe$3 = new DoR(magic, tagok, toList([]));
  _block$3 = el(_pipe$3);
  let value = _block$3;
  let _block$4;
  let _pipe$4 = new DoR(value, not$1, toList([]));
  _block$4 = el(_pipe$4);
  let res = _block$4;
  let terms = toList([ok, tagok, magic, value, res]);
  let $2 = new$7(res, terms, toList([]));
  let run_base = $2[0];
  let run4 = $2[1];
  let _block$5;
  let _pipe$5 = run_base;
  let _pipe$6 = migrate(_pipe$5, not_base);
  _block$5 = migrate(_pipe$6, default_base$1);
  let base = _block$5;
  return [base, run4];
}

// build/dev/javascript/editor/view_pre.mjs
var Text3 = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Flat = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Join = class extends CustomType {
  constructor($0, $1) {
    super();
    this[0] = $0;
    this[1] = $1;
  }
};
var Parens = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Brackets = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Braces = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Indent = class extends CustomType {
  constructor($0, $1) {
    super();
    this[0] = $0;
    this[1] = $1;
  }
};
var Style = class extends CustomType {
  constructor($0, $1) {
    super();
    this[0] = $0;
    this[1] = $1;
  }
};
function name_attrs() {
  return toList([class$("text-green-200")]);
}
function select_attrs() {
  return toList([class$("bg-black/50")]);
}
function render(loop$r, loop$indent, loop$attrs) {
  while (true) {
    let r = loop$r;
    let indent = loop$indent;
    let attrs = loop$attrs;
    if (r instanceof Text3) {
      let s = r[0];
      let s$1 = repeat(" ", indent) + s;
      return guard(
        is_empty2(attrs),
        toList([text3(s$1)]),
        () => {
          return toList([span(attrs, toList([text3(s$1)]))]);
        }
      );
    } else if (r instanceof Flat) {
      let rs = r[0];
      let _pipe = rs;
      let _pipe$1 = map(
        _pipe,
        (_capture) => {
          return render(_capture, 0, attrs);
        }
      );
      let _pipe$2 = prepend2(_pipe$1, render(new Text3(""), indent, attrs));
      return flatten(_pipe$2);
    } else if (r instanceof Join) {
      let rs = r[0];
      let r$1 = r[1];
      let _pipe = rs;
      let _pipe$1 = intersperse(_pipe, r$1);
      let _pipe$2 = new Flat(_pipe$1);
      loop$r = _pipe$2;
      loop$indent = indent;
      loop$attrs = attrs;
    } else if (r instanceof Parens) {
      let r$1 = r[0];
      let _pipe = toList([new Text3("("), r$1, new Text3(")")]);
      let _pipe$1 = new Flat(_pipe);
      loop$r = _pipe$1;
      loop$indent = indent;
      loop$attrs = attrs;
    } else if (r instanceof Brackets) {
      let r$1 = r[0];
      let _pipe = toList([new Text3("["), r$1, new Text3("]")]);
      let _pipe$1 = new Flat(_pipe);
      loop$r = _pipe$1;
      loop$indent = indent;
      loop$attrs = attrs;
    } else if (r instanceof Braces) {
      let r$1 = r[0];
      let _pipe = toList([new Text3("{"), r$1, new Text3("}")]);
      let _pipe$1 = new Flat(_pipe);
      loop$r = _pipe$1;
      loop$indent = indent;
      loop$attrs = attrs;
    } else if (r instanceof Indent) {
      let r$1 = r[0];
      let new$8 = r[1];
      loop$r = r$1;
      loop$indent = new$8 + indent;
      loop$attrs = attrs;
    } else {
      let r$1 = r[0];
      let new_attrs = r[1];
      loop$r = r$1;
      loop$indent = indent;
      loop$attrs = (() => {
        let _pipe = new_attrs;
        return append(_pipe, attrs);
      })();
    }
  }
}
function view_ast(tag, kids, parens, indent) {
  let _block;
  let $ = decode_node(tag, kids);
  if ($ instanceof Id) {
    let id2 = $[0];
    _block = new Text3(id2);
  } else if ($ instanceof Do) {
    let f = $.f;
    let args = $.args;
    let _block$1;
    let _pipe2 = args;
    _block$1 = map(_pipe2, (arg) => {
      return arg(false, 0);
    });
    let args$1 = _block$1;
    let _block$2;
    let _pipe$1 = args$1;
    let _pipe$2 = new Join(_pipe$1, new Text3(","));
    _block$2 = new Parens(_pipe$2);
    let args$2 = _block$2;
    let _pipe$3 = toList([f(true, 0), args$2]);
    _block = new Flat(_pipe$3);
  } else if ($ instanceof DoR) {
    let arg = $.arg;
    let f = $.f;
    let args = $.args;
    let args$1 = guard(
      is_empty2(args),
      new Text3(""),
      () => {
        let _block$12;
        let _pipe3 = args;
        _block$12 = map(_pipe3, (arg2) => {
          return arg2(false, 0);
        });
        let args$12 = _block$12;
        let _pipe$1 = toList([
          new Text3(""),
          (() => {
            let _pipe$12 = args$12;
            let _pipe$22 = new Flat(_pipe$12);
            return new Indent(_pipe$22, 4);
          })(),
          new Text3("")
        ]);
        let _pipe$2 = new Join(_pipe$1, new Text3("\n"));
        return new Parens(_pipe$2);
      }
    );
    let _block$1;
    let _pipe2 = toList([arg(false, 0), new Text3(" \u27A4 "), f(true, 0), args$1]);
    _block$1 = new Flat(_pipe2);
    let r = _block$1;
    _block = guard(
      parens,
      (() => {
        let _pipe$1 = toList([new Text3(""), r, new Text3("")]);
        let _pipe$2 = new Join(_pipe$1, new Text3("\n"));
        return new Parens(_pipe$2);
      })(),
      () => {
        return r;
      }
    );
  } else if ($ instanceof With) {
    let ids = $.id;
    let continue$ = $.continue;
    let _block$1;
    let _pipe2 = ids;
    _block$1 = map(_pipe2, (x) => {
      return x(false, 0);
    });
    let ids$1 = _block$1;
    let _block$2;
    let _pipe$1 = ids$1;
    _block$2 = new Join(_pipe$1, new Text3(" "));
    let ids$2 = _block$2;
    _block = guard(
      parens,
      (() => {
        let _block$3;
        let _pipe$2 = toList([
          ids$2,
          new Text3(":\n"),
          (() => {
            let _pipe$22 = continue$(false, 0);
            return new Indent(_pipe$22, indent + 1);
          })()
        ]);
        _block$3 = new Flat(_pipe$2);
        let r = _block$3;
        let _pipe$3 = toList([
          new Text3(""),
          (() => {
            let _pipe$32 = r;
            return new Indent(_pipe$32, indent + 1);
          })(),
          new Text3("")
        ]);
        let _pipe$4 = new Join(_pipe$3, new Text3("\n"));
        return new Parens(_pipe$4);
      })(),
      () => {
        let _block$3;
        let _pipe$2 = toList([ids$2, new Text3(":\n"), continue$(false, indent)]);
        _block$3 = new Flat(_pipe$2);
        let r = _block$3;
        return r;
      }
    );
  } else if ($ instanceof Pair) {
    let a = $.a;
    let b = $.b;
    let _block$1;
    let _pipe2 = toList([a(true, 0), b(false, 0)]);
    let _pipe$1 = new Join(_pipe2, new Text3(" "));
    _block$1 = new Parens(_pipe$1);
    let ab = _block$1;
    let _block$2;
    let _pipe$2 = toList([new Text3(","), ab]);
    _block$2 = new Flat(_pipe$2);
    let r = _block$2;
    _block = r;
  } else if ($ instanceof If) {
    let cases = $.cases;
    let _block$1;
    let _pipe2 = cases;
    _block$1 = map(_pipe2, (x) => {
      return x(true, indent + 1);
    });
    let cases$1 = _block$1;
    let cases$2 = flatten(
      toList([toList([new Text3("if")]), cases$1, toList([new Text3("")])])
    );
    let _block$2;
    let _pipe$1 = cases$2;
    _block$2 = new Join(_pipe$1, new Text3("\n"));
    let r = _block$2;
    _block = r;
  } else if ($ instanceof Try) {
    let id2 = $.id;
    let cases = $.cases;
    let continue$ = $.continue;
    _block = new Text3("try");
  } else if ($ instanceof Text2) {
    let x = $[0];
    let _pipe2 = toList([new Text3("text"), new Parens(x(false, 0))]);
    _block = new Flat(_pipe2);
  } else {
    let tag$1 = $[0];
    let kids$1 = $[1];
    _block = new Text3("unknown: " + tag$1);
  }
  let _pipe = _block;
  return new Indent(_pipe, indent);
}
function view_tree(hash2, base) {
  return (parens, indent) => {
    let _pipe = lazy_or(
      (() => {
        let _pipe2 = base.names;
        let _pipe$1 = map_get(_pipe2, hash2);
        return map3(
          _pipe$1,
          (name) => {
            let _pipe$2 = new Text3(name);
            return new Style(_pipe$2, name_attrs());
          }
        );
      })(),
      () => {
        let _pipe2 = base.terms;
        let _pipe$1 = map_get(_pipe2, hash2);
        return map3(
          _pipe$1,
          (node) => {
            let _block;
            let _pipe$2 = node.kids;
            _block = map(
              _pipe$2,
              (_capture) => {
                return view_tree(_capture, base);
              }
            );
            let kids = _block;
            return view_ast(node.tag, kids, parens, indent);
          }
        );
      }
    );
    return unwrap(_pipe, new Text3("not found: " + hash2));
  };
}
function view_zip(base) {
  return (inside, zip2) => {
    let kids = flatten(
      toList([
        (() => {
          let _pipe = zip2.before;
          return map(
            _pipe,
            (_capture) => {
              return view_tree(_capture, base);
            }
          );
        })(),
        toList([inside]),
        (() => {
          let _pipe = zip2.after;
          return map(
            _pipe,
            (_capture) => {
              return view_tree(_capture, base);
            }
          );
        })()
      ])
    );
    return (parens, indent) => {
      return view_ast(zip2.tag, kids, parens, indent);
    };
  };
}
function view_nav(nav, base) {
  let initial = (parens, indent) => {
    let _pipe2 = try$(
      (() => {
        let _pipe3 = base.names;
        return map_get(_pipe3, hash(nav.now));
      })(),
      (name) => {
        let _pipe3 = new Text3(name);
        let _pipe$12 = new Style(_pipe3, select_attrs());
        let _pipe$2 = new Style(_pipe$12, name_attrs());
        return new Ok(_pipe$2);
      }
    );
    return unwrap(
      _pipe2,
      (() => {
        let _block2;
        let _pipe$12 = nav.now.kids;
        _block2 = map(
          _pipe$12,
          (_capture) => {
            return view_tree(_capture, base);
          }
        );
        let kids = _block2;
        let _pipe$2 = view_ast(nav.now.tag, kids, parens, indent);
        return new Style(_pipe$2, select_attrs());
      })()
    );
  };
  let _block;
  let _pipe = nav.history;
  _block = fold(_pipe, initial, view_zip(base));
  let r = _block;
  let _block$1;
  let _pipe$1 = r(false, 0);
  _block$1 = render(_pipe$1, 0, toList([]));
  let r$1 = _block$1;
  return pre(toList([]), toList([code(toList([]), r$1)]));
}

// build/dev/javascript/editor/editor.mjs
var FILEPATH2 = "src/editor.gleam";
var Navigate = class extends CustomType {
};
var Modify2 = class extends CustomType {
};
var Insert3 = class extends CustomType {
};
var Delete2 = class extends CustomType {
};
var Name2 = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Model = class extends CustomType {
  constructor(nav, base, binds2, mode) {
    super();
    this.nav = nav;
    this.base = base;
    this.binds = binds2;
    this.mode = mode;
  }
};
var Keydown = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
var Keyup = class extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
};
function init(_) {
  let binds2 = binds();
  let $ = not_run();
  let base = $[0];
  let final = $[1];
  let _block;
  let _pipe = final;
  _block = second(_pipe);
  let final$1 = _block;
  let keydown = from(
    (dispatch) => {
      return subscribeKeydown(
        (key) => {
          return dispatch(new Keydown(key));
        }
      );
    }
  );
  let keyup = from(
    (dispatch) => {
      return subscribeKeyup((key) => {
        return dispatch(new Keyup(key));
      });
    }
  );
  let effect = batch(toList([keydown, keyup]));
  let mode = new Navigate();
  return [new Model(new Nav(final$1, toList([])), base, binds2, mode), effect];
}
function key_up(model, action) {
  let $ = model.mode;
  if ($ instanceof Insert3) {
    if (action instanceof Insert2) {
      let _record = model;
      return new Model(_record.nav, _record.base, _record.binds, new Navigate());
    } else {
      return model;
    }
  } else if ($ instanceof Delete2) {
    if (action instanceof Delete) {
      let _record = model;
      return new Model(_record.nav, _record.base, _record.binds, new Navigate());
    } else {
      return model;
    }
  } else {
    return model;
  }
}
function run3(model, insert4, delete$2, navigate) {
  let del_mode = model.mode;
  let $ = model.mode;
  if ($ instanceof Navigate) {
    let _block;
    let $2 = navigate(model.nav, model.base);
    if ($2 instanceof Ok) {
      let new$8 = $2[0];
      _block = new$8;
    } else {
      _block = [model.nav, model.base];
    }
    let $1 = _block;
    let nav = $1[0];
    let base = $1[1];
    let _record = model;
    return new Model(nav, base, _record.binds, _record.mode);
  } else if ($ instanceof Insert3) {
    let _block;
    let $2 = insert4(model.nav, model.base);
    if ($2 instanceof Ok) {
      let nav2 = $2[0][0];
      let base2 = $2[0][1];
      _block = [nav2, base2, new Modify2()];
    } else {
      _block = [model.nav, model.base, model.mode];
    }
    let $1 = _block;
    let nav = $1[0];
    let base = $1[1];
    let mode = $1[2];
    let _record = model;
    return new Model(nav, base, _record.binds, mode);
  } else if ($ instanceof Delete2) {
    let _block;
    let $2 = delete$2(model.nav);
    if ($2 instanceof Ok) {
      let nav2 = $2[0];
      _block = [nav2, del_mode];
    } else {
      _block = [model.nav, model.mode];
    }
    let $1 = _block;
    let nav = $1[0];
    let mode = $1[1];
    let _record = model;
    return new Model(nav, _record.base, _record.binds, mode);
  } else {
    return model;
  }
}
function key_down(model, action) {
  let base_down = (nav, base) => {
    let id2 = hash(nav.now);
    return guard(
      (() => {
        let _pipe = base.names;
        return has_key(_pipe, id2);
      })(),
      (() => {
        let _block;
        let _pipe = base.names;
        _block = delete$(_pipe, id2);
        let names = _block;
        let _block$1;
        let _record = base;
        _block$1 = new Base(_record.terms, names);
        let base$1 = _block$1;
        return new Ok([nav, base$1]);
      })(),
      () => {
        return down(nav, base);
      }
    );
  };
  if (action instanceof Up) {
    return run3(model, up_insert, up_delete, up);
  } else if (action instanceof Down) {
    return run3(model, down_insert, down_delete, base_down);
  } else if (action instanceof Left) {
    return run3(model, left_insert, left_delete, left);
  } else if (action instanceof Right) {
    return run3(model, right_insert, right_delete, right);
  } else if (action instanceof Insert2) {
    return guard(
      isEqual(model.mode, new Navigate()),
      (() => {
        let _record = model;
        return new Model(_record.nav, _record.base, _record.binds, new Insert3());
      })(),
      () => {
        return model;
      }
    );
  } else if (action instanceof Delete) {
    return guard(
      isEqual(model.mode, new Navigate()),
      (() => {
        let _record = model;
        return new Model(_record.nav, _record.base, _record.binds, new Delete2());
      })(),
      () => {
        return model;
      }
    );
  } else if (action instanceof Run) {
    let node = model.nav.now;
    let $ = run_node(node, model.base, default_ctx());
    if ($ instanceof Ok) {
      let node$1 = $[0][0];
      let base = $[0][1];
      let nav = new Nav(node$1, model.nav.history);
      let _record = model;
      return new Model(nav, base, _record.binds, _record.mode);
    } else {
      let msg = $[0];
      echo("couldn't run: " + msg, "src/editor.gleam", 206);
      return model;
    }
  } else if (action instanceof Modify) {
    let _record = model;
    return new Model(_record.nav, _record.base, _record.binds, new Modify2());
  } else {
    let _record = model;
    return new Model(_record.nav, _record.base, _record.binds, new Name2(""));
  }
}
function update2(model, msg) {
  if (msg instanceof Keydown) {
    let x = msg[0];
    echo("down: " + x, "src/editor.gleam", 70);
    let $ = model.mode;
    if ($ instanceof Modify2) {
      let node = model.nav.now;
      if (x === "Enter") {
        let mode = new Navigate();
        let _block;
        let _record = model;
        _block = new Model(_record.nav, _record.base, _record.binds, mode);
        let model$1 = _block;
        return [model$1, none()];
      } else if (x === "Backspace") {
        let _block;
        let _pipe = node.tag;
        _block = drop_end(_pipe, 1);
        let tag = _block;
        let node$1 = new Node(tag, node.kids);
        let id2 = hash(node$1);
        let _block$1;
        let _record = model.nav;
        _block$1 = new Nav(node$1, _record.history);
        let nav = _block$1;
        let _block$2;
        let _pipe$1 = model.base.terms;
        _block$2 = insert(_pipe$1, id2, node$1);
        let terms = _block$2;
        let _block$3;
        let _record$1 = model.base;
        _block$3 = new Base(terms, _record$1.names);
        let base = _block$3;
        let _block$4;
        let _record$2 = model;
        _block$4 = new Model(nav, base, _record$2.binds, _record$2.mode);
        let model$1 = _block$4;
        return [model$1, none()];
      } else {
        return guard(
          string_length(x) !== 1,
          [model, none()],
          () => {
            let node$1 = new Node(node.tag + x, node.kids);
            let id2 = hash(node$1);
            let _block;
            let _record = model.nav;
            _block = new Nav(node$1, _record.history);
            let nav = _block;
            let _block$1;
            let _pipe = model.base.terms;
            _block$1 = insert(_pipe, id2, node$1);
            let terms = _block$1;
            let _block$2;
            let _record$1 = model.base;
            _block$2 = new Base(terms, _record$1.names);
            let base = _block$2;
            let _block$3;
            let _record$2 = model;
            _block$3 = new Model(nav, base, _record$2.binds, _record$2.mode);
            let model$1 = _block$3;
            return [model$1, none()];
          }
        );
      }
    } else if ($ instanceof Name2) {
      let name = $[0];
      if (x === "Enter") {
        let mode = new Navigate();
        let id2 = hash(model.nav.now);
        let _block;
        let _pipe = model.base.terms;
        _block = insert(_pipe, id2, model.nav.now);
        let terms = _block;
        let _block$1;
        let _pipe$1 = model.base.names;
        _block$1 = insert(_pipe$1, id2, name);
        let names = _block$1;
        let base = new Base(terms, names);
        let _block$2;
        let _record = model;
        _block$2 = new Model(_record.nav, base, _record.binds, mode);
        let model$1 = _block$2;
        return [model$1, none()];
      } else if (x === "Backspace") {
        let _block;
        let _pipe = name;
        _block = drop_end(_pipe, 1);
        let name$1 = _block;
        let _block$1;
        let _record = model;
        _block$1 = new Model(
          _record.nav,
          _record.base,
          _record.binds,
          new Name2(name$1)
        );
        let model$1 = _block$1;
        return [model$1, none()];
      } else {
        return guard(
          string_length(x) !== 1,
          [model, none()],
          () => {
            let _block;
            let _record = model;
            _block = new Model(
              _record.nav,
              _record.base,
              _record.binds,
              new Name2(name + x)
            );
            let model$1 = _block;
            return [model$1, none()];
          }
        );
      }
    } else {
      let $1 = (() => {
        let _pipe = model.binds;
        return key_find(
          _pipe,
          (() => {
            let _pipe$1 = x;
            return lowercase(_pipe$1);
          })()
        );
      })();
      if ($1 instanceof Ok) {
        let action = $1[0];
        let _block;
        let _pipe = model;
        _block = key_down(_pipe, action);
        let model$1 = _block;
        return [model$1, none()];
      } else {
        return [model, none()];
      }
    }
  } else {
    let x = msg[0];
    echo("up: " + x, "src/editor.gleam", 61);
    let _pipe = try$(
      (() => {
        let _pipe2 = model.binds;
        return key_find(_pipe2, x);
      })(),
      (action) => {
        let _block;
        let _pipe2 = model;
        _block = key_up(_pipe2, action);
        let model$1 = _block;
        let _pipe$1 = [model$1, none()];
        return new Ok(_pipe$1);
      }
    );
    return unwrap(_pipe, [model, none()]);
  }
}
function view_bind(bind) {
  let key = bind[0];
  let action = bind[1];
  return span(
    toList([]),
    toList([
      text3(str(action)),
      span(
        toList([class$("bg-black/50 p-2 ml-2")]),
        toList([
          text3(
            (() => {
              let _pipe = key;
              return capitalise(_pipe);
            })()
          )
        ])
      )
    ])
  );
}
function view_binds(binds2) {
  return div(
    toList([class$("space-x-8")]),
    (() => {
      let _pipe = binds2;
      return map(_pipe, view_bind);
    })()
  );
}
var wallpaper = "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fcdn.wallpapersafari.com%2F12%2F90%2FM67kEJ.jpg&f=1&nofb=1&ipt=b3891a3fb297a81aa3b9df3cae22e7fca14b20385a1cd9f02e7441ea9fdb71fc";
function view(model) {
  return div(
    toList([
      class$(
        "flex flex-col items-center justify-center min-h-screen bg-cover bg-center"
      ),
      attribute2("style", "background-image: url('" + wallpaper + "')")
    ]),
    toList([
      div(
        toList([
          class$(
            "bg-black/20 backdrop-blur-md rounded-3xl p-16 shadow-lg space-y-8 text-2xl"
          )
        ]),
        toList([view_nav(model.nav, model.base)])
      ),
      footer(
        toList([
          class$(
            "bg-black/30 backdrop-blur-sm p-4 flex justify-center fixed bottom-0 left-0 right-0"
          )
        ]),
        toList([view_binds(model.binds)])
      )
    ])
  );
}
function main() {
  let app = application(init, update2, view);
  let $ = start3(app, "#app", void 0);
  if (!($ instanceof Ok)) {
    throw makeError(
      "let_assert",
      FILEPATH2,
      "editor",
      28,
      "main",
      "Pattern match failed, no pattern matched the value.",
      { value: $, start: 501, end: 550, pattern_start: 512, pattern_end: 517 }
    );
  }
  return void 0;
}
function echo(value, file, line) {
  const grey = "\x1B[90m";
  const reset_color = "\x1B[39m";
  const file_line = `${file}:${line}`;
  const string_value = echo$inspect(value);
  if (globalThis.process?.stderr?.write) {
    const string5 = `${grey}${file_line}${reset_color}
${string_value}
`;
    process.stderr.write(string5);
  } else if (globalThis.Deno) {
    const string5 = `${grey}${file_line}${reset_color}
${string_value}
`;
    globalThis.Deno.stderr.writeSync(new TextEncoder().encode(string5));
  } else {
    const string5 = `${file_line}
${string_value}`;
    globalThis.console.log(string5);
  }
  return value;
}
function echo$inspectString(str2) {
  let new_str = '"';
  for (let i = 0; i < str2.length; i++) {
    let char = str2[i];
    if (char == "\n") new_str += "\\n";
    else if (char == "\r") new_str += "\\r";
    else if (char == "	") new_str += "\\t";
    else if (char == "\f") new_str += "\\f";
    else if (char == "\\") new_str += "\\\\";
    else if (char == '"') new_str += '\\"';
    else if (char < " " || char > "~" && char < "\xA0") {
      new_str += "\\u{" + char.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0") + "}";
    } else {
      new_str += char;
    }
  }
  new_str += '"';
  return new_str;
}
function echo$inspectDict(map4) {
  let body = "dict.from_list([";
  let first3 = true;
  let key_value_pairs = [];
  map4.forEach((value, key) => {
    key_value_pairs.push([key, value]);
  });
  key_value_pairs.sort();
  key_value_pairs.forEach(([key, value]) => {
    if (!first3) body = body + ", ";
    body = body + "#(" + echo$inspect(key) + ", " + echo$inspect(value) + ")";
    first3 = false;
  });
  return body + "])";
}
function echo$inspectCustomType(record) {
  const props = globalThis.Object.keys(record).map((label) => {
    const value = echo$inspect(record[label]);
    return isNaN(parseInt(label)) ? `${label}: ${value}` : value;
  }).join(", ");
  return props ? `${record.constructor.name}(${props})` : record.constructor.name;
}
function echo$inspectObject(v) {
  const name = Object.getPrototypeOf(v)?.constructor?.name || "Object";
  const props = [];
  for (const k of Object.keys(v)) {
    props.push(`${echo$inspect(k)}: ${echo$inspect(v[k])}`);
  }
  const body = props.length ? " " + props.join(", ") + " " : "";
  const head = name === "Object" ? "" : name + " ";
  return `//js(${head}{${body}})`;
}
function echo$inspect(v) {
  const t = typeof v;
  if (v === true) return "True";
  if (v === false) return "False";
  if (v === null) return "//js(null)";
  if (v === void 0) return "Nil";
  if (t === "string") return echo$inspectString(v);
  if (t === "bigint" || t === "number") return v.toString();
  if (globalThis.Array.isArray(v))
    return `#(${v.map(echo$inspect).join(", ")})`;
  if (v instanceof List)
    return `[${v.toArray().map(echo$inspect).join(", ")}]`;
  if (v instanceof UtfCodepoint)
    return `//utfcodepoint(${String.fromCodePoint(v.value)})`;
  if (v instanceof BitArray) return echo$inspectBitArray(v);
  if (v instanceof CustomType) return echo$inspectCustomType(v);
  if (echo$isDict(v)) return echo$inspectDict(v);
  if (v instanceof Set)
    return `//js(Set(${[...v].map(echo$inspect).join(", ")}))`;
  if (v instanceof RegExp) return `//js(${v})`;
  if (v instanceof Date) return `//js(Date("${v.toISOString()}"))`;
  if (v instanceof Function) {
    const args = [];
    for (const i of Array(v.length).keys())
      args.push(String.fromCharCode(i + 97));
    return `//fn(${args.join(", ")}) { ... }`;
  }
  return echo$inspectObject(v);
}
function echo$inspectBitArray(bitArray) {
  let endOfAlignedBytes = bitArray.bitOffset + 8 * Math.trunc(bitArray.bitSize / 8);
  let alignedBytes = bitArraySlice(
    bitArray,
    bitArray.bitOffset,
    endOfAlignedBytes
  );
  let remainingUnalignedBits = bitArray.bitSize % 8;
  if (remainingUnalignedBits > 0) {
    let remainingBits = bitArraySliceToInt(
      bitArray,
      endOfAlignedBytes,
      bitArray.bitSize,
      false,
      false
    );
    let alignedBytesArray = Array.from(alignedBytes.rawBuffer);
    let suffix = `${remainingBits}:size(${remainingUnalignedBits})`;
    if (alignedBytesArray.length === 0) {
      return `<<${suffix}>>`;
    } else {
      return `<<${Array.from(alignedBytes.rawBuffer).join(", ")}, ${suffix}>>`;
    }
  } else {
    return `<<${Array.from(alignedBytes.rawBuffer).join(", ")}>>`;
  }
}
function echo$isDict(value) {
  try {
    return value instanceof Dict;
  } catch {
    return false;
  }
}

// build/.lustre/entry.mjs
main();
