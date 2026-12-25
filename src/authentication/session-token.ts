import { SignJWT, jwtVerify } from "jose";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  verified?: boolean;
  tokenVersion?: number;
  iat?: number;
}

function getJwtSecret() {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    return new TextEncoder().encode(envSecret);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable (min 32 chars) is required in production.");
  }
  return new TextEncoder().encode("local-development-fallback-secret-min-32-chars");
}

export async function signSessionToken(payload: Omit<SessionPayload, "iat">): Promise<string> {
  return new SignJWT({
    ...payload,
    tokenVersion: payload.tokenVersion ?? 1,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.role === "string"
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        name: typeof payload.name === "string" ? payload.name : "Traveler",
        role: payload.role,
        verified: Boolean(payload.verified),
        tokenVersion:
          typeof payload.tokenVersion === "number" ? payload.tokenVersion : 1,
        iat: typeof payload.iat === "number" ? payload.iat : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}
