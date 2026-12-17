import { z } from "zod";

// The reset-password form's schema (moved out of ResetPassword.tsx unchanged; it is built inside the page because its
// messages use t).
export const createResetPasswordSchema = (
  t: (key: string, interpolations?: Record<string, string | number>) => string
) =>
  z
    .object({
      password: z
        .string()
        .min(8, { message: t("reset.validation.passwordLength") })
        .regex(/[A-Z]/, {
          message: t("reset.validation.passwordUppercase"),
        })
        .regex(/[a-z]/, {
          message: t("reset.validation.passwordLowercase"),
        })
        .regex(/[0-9]/, { message: t("reset.validation.passwordNumber") }),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation.passwordMismatch"),
      path: ["confirmPassword"],
    });

export type ResetPasswordFormData = z.infer<
  ReturnType<typeof createResetPasswordSchema>
>;
