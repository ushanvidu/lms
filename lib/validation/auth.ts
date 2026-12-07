import { z } from "zod";

/** Sign-in / sign-up forms. Better Auth checks the same rules again on the server. */
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

const email = z.string().trim().toLowerCase().min(1, "Enter your email.").max(254).email("Enter a valid email address.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email,
  password: z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`).max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`),
});

/** The shared auth form: sign-in ignores the name field (always ""). */
export const signInFormSchema = signInSchema.extend({ name: z.string().max(80) });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
