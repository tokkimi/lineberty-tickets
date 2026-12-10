import { readFile } from "node:fs/promises";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
};

type User = PublicUser & { password: string; also?: string[] };

const file = "/workspace/data/users.json";

async function users(): Promise<User[]> {
  const raw = await readFile(file, "utf8");
  return JSON.parse(raw) as User[];
}

export async function checkVisitor(email: string, password: string): Promise<PublicUser | null> {
  const list = await users();
  const typed = email.trim().toLowerCase();
  const found = list.find((u) => {
    const emails = [u.email, ...(u.also ?? [])].map((item) => item.toLowerCase());
    return emails.includes(typed) && u.password === password;
  });
  if (!found) return null;
  const { password: _password, also: _also, ...pub } = found;
  return pub;
}

export async function checkAdmin(password: string) {
  return password === "AdminL074";
}
