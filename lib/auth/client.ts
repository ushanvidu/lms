"use client";

import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

/** Browser auth client. Same-origin: the dashboard and /api/auth share app.PLATFORM_DOMAIN. */
export const authClient = createAuthClient({ plugins: [adminClient()] });
