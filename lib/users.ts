// Server-only account store. Uses Vercel KV / Upstash Redis when configured,
// otherwise a local JSON file for `next dev`. Never import this from a client
// component.

import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";

export interface UserVerification {
  codeHash: string;
  expiresAt: number;
  sentAt: number;
  attempts: number;
}

export interface StoredUser {
  id: string;
  email: string;
  name: string;
  handle: string;
  bio: string;
  color: string;
  joinedAt: string;
  passwordHash: string;
  verified: boolean;
  favoriteTopics: string[];
  verification?: UserVerification;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  handle: string;
  bio: string;
  color: string;
  joinedAt: string;
  verified: boolean;
  favoriteTopics: string[];
}

// What other visitors may see. Emails stay private to the account owner.
export type DirectoryUser = Omit<PublicUser, "email">;

const USERS_KEY = "jewtube:users:v1";
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const AUTH_SECRET = process.env.AUTH_SECRET || "jewtube-dev-secret-change-me";
const FILE = path.join(process.cwd(), ".data", "users.json");

export const storageMode: "kv" | "file" = KV_URL && KV_TOKEN ? "kv" : "file";
export const persistentStorage = storageMode === "kv";

async function kv(...command: (string | number)[]): Promise<any> {
  const res = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`KV ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(String(data.error));
  return data.result;
}

async function readAll(): Promise<StoredUser[]> {
  if (storageMode === "kv") {
    const raw = await kv("GET", USERS_KEY);
    return parseUsers(raw);
  }
  try {
    return parseUsers(await fs.readFile(FILE, "utf8"));
  } catch {
    return [];
  }
}

// Serialize writes in this process so two requests cannot clobber each other.
let writeChain: Promise<unknown> = Promise.resolve();

function writeAll(users: StoredUser[]): Promise<void> {
  const run = async () => {
    const body = JSON.stringify(users);
    if (storageMode === "kv") {
      await kv("SET", USERS_KEY, body);
      return;
    }
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, body, "utf8");
  };
  writeChain = writeChain.then(run, run);
  return writeChain as Promise<void>;
}

function parseUsers(raw: unknown): StoredUser[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

export function toPublic(user: StoredUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    handle: user.handle,
    bio: user.bio || "",
    color: user.color || "bg-emerald-600",
    joinedAt: user.joinedAt,
    verified: Boolean(user.verified),
    favoriteTopics: user.favoriteTopics || [],
  };
}

export function toDirectory(user: StoredUser): DirectoryUser {
  const { email: _email, ...rest } = toPublic(user);
  return rest;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function normalizeHandle(handle: string): string {
  const base = handle
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_.-]/g, "");
  return base ? `@${base}` : "";
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function checkPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = (stored || "").split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  try {
    const expected = Buffer.from(hash, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function makeVerificationCode(): string {
  // 6 digits, zero-padded, cryptographically random.
  return String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, "0");
}

export function hashCode(email: string, code: string): string {
  return createHash("sha256").update(`${AUTH_SECRET}:${email}:${code}`).digest("hex");
}

export function checkCode(email: string, code: string, storedHash: string): boolean {
  const a = Buffer.from(hashCode(email, code), "hex");
  const b = Buffer.from(storedHash || "", "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function listUsers(): Promise<StoredUser[]> {
  return readAll();
}

export async function findUser(email: string): Promise<StoredUser | undefined> {
  const target = normalizeEmail(email);
  return (await readAll()).find((u) => u.email === target);
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  handle: string;
  bio: string;
  color: string;
}): Promise<StoredUser> {
  const users = await readAll();
  const email = normalizeEmail(input.email);

  if (users.some((u) => u.email === email)) throw new Error("EMAIL_TAKEN");
  if (users.some((u) => u.handle.toLowerCase() === input.handle.toLowerCase()))
    throw new Error("HANDLE_TAKEN");

  const user: StoredUser = {
    id: randomUUID(),
    email,
    name: input.name,
    handle: input.handle,
    bio: input.bio || "",
    color: input.color || "bg-emerald-600",
    joinedAt: new Date().toISOString(),
    passwordHash: hashPassword(input.password),
    verified: false,
    favoriteTopics: [],
  };
  users.push(user);
  await writeAll(users);
  return user;
}

export async function updateUser(
  email: string,
  patch: Partial<StoredUser>
): Promise<StoredUser | undefined> {
  const target = normalizeEmail(email);
  const users = await readAll();
  const idx = users.findIndex((u) => u.email === target);
  if (idx === -1) return undefined;
  users[idx] = { ...users[idx], ...patch, email: users[idx].email, id: users[idx].id };
  await writeAll(users);
  return users[idx];
}

export async function findById(id: string): Promise<StoredUser | undefined> {
  return (await readAll()).find((u) => u.id === id);
}
