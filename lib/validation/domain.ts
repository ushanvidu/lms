import { z } from "zod";
import { normalizeDomainInput } from "@/lib/domains/names";
import { classifyHost } from "@/lib/tenancy/host";

/**
 * A custom domain a teacher may connect: a real public host name that isn't ours. Shared by the
 * dashboard form and the server action. `platformDomain` is PLATFORM_DOMAIN.
 */
export function customDomainSchema(platformDomain: string) {
  const platformHost = platformDomain.replace(/:\d+$/, "");
  return z
    .string()
    .max(253, "That domain is too long")
    .transform((value, ctx) => {
      const domain = normalizeDomainInput(value);
      if (!domain) {
        ctx.addIssue({ code: "custom", message: "Enter a domain such as kavindumaths.lk or www.kavindumaths.lk" });
        return z.NEVER;
      }
      return domain;
    })
    .refine((d) => d !== platformHost && !d.endsWith(`.${platformHost}`), "Your free address is already set up; enter a domain you own")
    .refine((d) => classifyHost(d, platformDomain).kind === "custom", "This domain can't be used")
    .refine((d) => !/(^|\.)(localhost|local|internal|test|example|invalid)$/.test(d), "Use a public domain");
}
