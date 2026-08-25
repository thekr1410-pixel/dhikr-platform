import { readFile, writeFile } from "node:fs/promises";
import { buildMinutesVisualWordBlob } from "../client/src/lib/exportMinutes.ts";

const pageOne = await readFile("/home/ubuntu/minutes-rendered-1.png");
const pageTwo = await readFile("/home/ubuntu/minutes-rendered-2.png");
const toArrayBuffer = (buffer) => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
const wordBlob = await buildMinutesVisualWordBlob(toArrayBuffer(pageOne), toArrayBuffer(pageTwo));
await writeFile("/home/ubuntu/minutes-template-preview.docx", Buffer.from(await wordBlob.arrayBuffer()));
