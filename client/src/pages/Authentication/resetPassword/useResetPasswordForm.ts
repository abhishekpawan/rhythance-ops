import {
  createResetPasswordSchema,
  ResetPasswordFormData,
} from "../resetPasswordSchema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { useResetPasswordState } from "./useResetPasswordState";

export function useResetPasswordForm(
  ctx: ReturnType<typeof useResetPasswordState>
) {
  const { t } = ctx;
  const resetPasswordSchema = createResetPasswordSchema(t);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  return { resetPasswordSchema, register, handleSubmit, errors };
}
