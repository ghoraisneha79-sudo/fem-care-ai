// Neon offers both a plain URI and a quoted psql command. Never execute shell text.
export function connectionUri(raw?: string) {
  const value = raw?.trim() ?? "";
  const wrapped = /^(?:psql\s+|DATABASE_URL=)?(['"])(postgres(?:ql)?:\/\/[^'"\s]+)\1$/.exec(value);
  const uri = wrapped?.[2] ?? value;
  if (!/^postgres(?:ql)?:\/\/[^\s'"]+$/.test(uri)) return null;
  try {
    const parsed = new URL(uri);
    return parsed.hostname && parsed.username && parsed.password && parsed.pathname.length > 1 ? uri : null;
  } catch {
    return null;
  }
}

// Only emit fixed categories. Driver errors may contain connection or query data.
export function storageCode(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  switch (code) {
    case "28P01": case "28000": return "DB_AUTH";
    case "42501": return "DB_ACCESS";
    case "42P01": case "42703": case "3D000": return "DB_SCHEMA";
    case "23503": case "23505": case "23514": return "DB_CONSTRAINT";
    default: return "DB_QUERY";
  }
}
