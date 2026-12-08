
import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

let redis;
const limiters = new Map();

function getRedis() {
  if (!redis) {
    redis = Redis.fromEnv();
  }

  return redis;
}

function getLimiter(namespace, limit, window) {
  const key = `${namespace}:${limit}:${window}`;

  if (!limiters.has(key)) {
    limiters.set(
      key,
      new Ratelimit({
        redis: getRedis(),
        limiter: Ratelimit.slidingWindow(limit, window),
        prefix: `famexpense:${namespace}`,
        analytics: false,
      })
    );
  }

  return limiters.get(key);
}

export function getClientIp(request) {
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }

  return request.headers.get("x-real-ip") || "unknown";
}

export async function enforceRateLimit(request, rules) {
  try {
    for (const rule of rules) {
      const limiter = getLimiter(
        rule.namespace,
        rule.limit,
        rule.window
      );

 const result = await limiter.limit(rule.identifier);

      if (!result.success) {
        const retryAfter = Math.max(
          1,
          Math.ceil((result.reset - Date.now()) / 1000)
        );

        return NextResponse.json(
          {
            success: false,
            message: "Too many requests. Please try again later.",
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(retryAfter),
            },
          }
        );
      }
    }

    return null;
  } catch (error) {
    console.error("Rate limiting service error:", error);

    // Fail closed: do not allow protected requests
    // when the rate-limiting service is unavailable.
    return NextResponse.json(
      {
        success: false,
        message: "Security service temporarily unavailable. Please try again.",
      },
      { status: 503 }
    );
  }
}
