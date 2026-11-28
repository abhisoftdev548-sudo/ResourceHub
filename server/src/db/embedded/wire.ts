import { serialize, deserialize, type Document as BsonDocument } from "bson";

export const OP_REPLY = 1;
export const OP_QUERY = 2004;
export const OP_MSG = 2013;

export interface MongoMessage {
  requestID: number;
  responseTo: number;
  opCode: number;
  document: BsonDocument;
}

function readCString(buf: Buffer, offset: number): { value: string; next: number } {
  const end = buf.indexOf(0, offset);
  const value = buf.toString("utf8", offset, end);
  return { value, next: end + 1 };
}

/** Parses one complete wire-protocol message from a buffer. */
export function parseMessage(buf: Buffer): { message: MongoMessage; bytesConsumed: number } | null {
  if (buf.length < 16) return null;
  const messageLength = buf.readInt32LE(0);
  if (messageLength < 16 || messageLength > 64 * 1024 * 1024) {
    throw new Error(`Invalid message length ${messageLength}`);
  }
  if (buf.length < messageLength) return null;

  const requestID = buf.readInt32LE(4);
  const responseTo = buf.readInt32LE(8);
  const opCode = buf.readInt32LE(12);

  if (opCode === OP_MSG) {
    const flagBits = buf.readUInt32LE(16);
    const hasChecksum = (flagBits & 1) !== 0;
    const checksumSize = hasChecksum ? 4 : 0;
    let offset = 20;
    const kind = buf.readUInt8(offset);
    offset += 1;
    if (kind !== 0) {
      return { message: { requestID, responseTo, opCode, document: {} }, bytesConsumed: messageLength };
    }
    const docSize = buf.readInt32LE(offset);
    const docBuf = buf.subarray(offset, offset + docSize);
    const document = deserialize(docBuf, { promoteLongs: true }) as BsonDocument;
    offset += docSize + checksumSize;
    return {
      message: { requestID, responseTo, opCode, document },
      bytesConsumed: messageLength,
    };
  }

  if (opCode === OP_QUERY) {
    // Legacy query used by drivers for the initial handshake.
    // flags:int32, fullCollectionName:cstring, numberToSkip:int32,
    // numberToReturn:int32, query:document, [projection:document]
    let offset = 16;
    offset += 4; // flags
    const { value: collection, next } = readCString(buf, offset);
    offset = next;
    offset += 4; // numberToSkip
    offset += 4; // numberToReturn
    const docSize = buf.readInt32LE(offset);
    const document = deserialize(buf.subarray(offset, offset + docSize), { promoteLongs: true }) as BsonDocument;
    // Implied database from "admin.$cmd" style collection names
    const dbName = collection.split(".$")[0] ?? "admin";
    if (!("$db" in document)) document.$db = dbName;
    return {
      message: { requestID, responseTo, opCode, document },
      bytesConsumed: messageLength,
    };
  }

  // Unknown opcode — consume the frame so the stream keeps flowing.
  return { message: { requestID, responseTo, opCode, document: {} }, bytesConsumed: messageLength };
}

/** Serializes a response document into an OP_MSG frame. */
export function buildResponse(responseTo: number, requestID: number, document: BsonDocument): Buffer {
  const body = Buffer.from(serialize(document));
  const messageLength = 16 + 4 + 1 + body.length;
  const buf = Buffer.alloc(messageLength);
  buf.writeInt32LE(messageLength, 0);
  buf.writeInt32LE(requestID, 4);
  buf.writeInt32LE(responseTo, 8);
  buf.writeInt32LE(OP_MSG, 12);
  buf.writeUInt32LE(0, 16); // flagBits
  buf.writeUInt8(0, 20); // section kind 0
  body.copy(buf, 21);
  return buf;
}

/** Serializes a response document into a legacy OP_REPLY frame (for OP_QUERY handshakes). */
export function buildReply(responseTo: number, requestID: number, document: BsonDocument): Buffer {
  const body = Buffer.from(serialize(document));
  const messageLength = 16 + 4 + 8 + 4 + 4 + body.length;
  const buf = Buffer.alloc(messageLength);
  buf.writeInt32LE(messageLength, 0);
  buf.writeInt32LE(requestID, 4);
  buf.writeInt32LE(responseTo, 8);
  buf.writeInt32LE(OP_REPLY, 12);
  buf.writeInt32LE(0, 16); // responseFlags
  buf.writeBigInt64LE(0n, 20); // cursorID
  buf.writeInt32LE(0, 28); // startingFrom
  buf.writeInt32LE(1, 32); // numberReturned
  body.copy(buf, 36);
  return buf;
}
