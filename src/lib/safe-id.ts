export function assertSafeId(id: string): string {
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
    throw new Error(`Invalid identifier: ${id}`);
  }
  return id;
}
