import { apiRequest } from "@/shared/api/client";
import type {
  OnboardingTrack,
  PaymentDuration,
  User,
  UserPaymentStatus,
} from "@/shared/types";

export type ApiUser = {
  id: number | string;
  first_name: string;
  last_name: string;
  username: string;
  email?: string;
  verified?: boolean;
  avatar?: string | null;
  onboarding_track?: OnboardingTrack | null;
  role: User["role"];
  status: UserPaymentStatus;
  payment_duration?: PaymentDuration | null;
  subscription_starts_at?: string | null;
  subscription_expires_at?: string | null;
  subscription_active_days?: number | null;
  subscription_active?: boolean;
  created_at?: string;
};

export type AuthSessionResponse = {
  token: string;
  token_type: string;
  expires_at: string;
  expires_in: number;
  user: ApiUser;
};

export function mapAuthUser(user: ApiUser): User {
  const role = (user.role as string) === "super_admin" ? "admin" : user.role;

  return {
    id: String(user.id),
    name: `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.username,
    firstName: user.first_name,
    lastName: user.last_name,
    username: user.username,
    email: user.email || `${user.username}@lsih.local`,
    verified: user.verified ?? true,
    avatar: user.avatar ?? null,
    onboardingTrack: user.onboarding_track ?? null,
    role: role as User["role"],
    status: user.status,
    paymentDuration: user.payment_duration ?? null,
    subscriptionStartsAt: user.subscription_starts_at ?? null,
    subscriptionExpiresAt: user.subscription_expires_at ?? null,
    subscriptionActiveDays: user.subscription_active_days ?? null,
    subscriptionActive: user.subscription_active,
  };
}

export async function loginWithApi(username: string, password: string): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>("/auth/login", {
    method: "POST",
    body: { username, password },
  });
}

export async function registerWithApi(input: {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>("/auth/register", {
    method: "POST",
    body: {
      first_name: input.firstName,
      last_name: input.lastName,
      username: input.username,
      email: input.email,
      password: input.password,
      password_confirmation: input.confirmPassword,
    },
  });
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export async function resetPasswordWithApi(input: {
  email: string;
  token: string;
  password: string;
  confirmPassword: string;
}): Promise<{ message: string }> {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: {
      email: input.email,
      token: input.token,
      password: input.password,
      password_confirmation: input.confirmPassword,
    },
  });
}

export async function fetchCurrentUser(token: string): Promise<User> {
  const response = await apiRequest<{ data: ApiUser } | ApiUser>("/user", { token });
  const user = "data" in response && response.data ? response.data : (response as ApiUser);
  return mapAuthUser(user);
}

export async function logoutWithApi(token: string): Promise<void> {
  await apiRequest("/auth/logout", { method: "POST", token });
}

export async function changePasswordWithApi(
  token: string,
  input: {
    currentPassword: string;
    password: string;
    confirmPassword: string;
  },
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/auth/change-password", {
    method: "POST",
    token,
    body: {
      current_password: input.currentPassword,
      password: input.password,
      password_confirmation: input.confirmPassword,
    },
  });
}

export async function fetchVerifyStatus(token: string): Promise<{ verified: boolean; user: User }> {
  const response = await apiRequest<{ data: { verified: boolean; user: ApiUser } }>("/auth/verify/status", {
    token,
  });
  return { verified: response.data.verified, user: mapAuthUser(response.data.user) };
}

export async function sendEmailOtp(token: string): Promise<{ message: string; email?: string; debug_code?: string }> {
  return apiRequest("/auth/verify/email/send", { method: "POST", token });
}

export async function confirmEmailOtp(token: string, code: string): Promise<User> {
  const response = await apiRequest<{ data: { user: ApiUser } }>("/auth/verify/email", {
    method: "POST",
    token,
    body: { code },
  });
  return mapAuthUser(response.data.user);
}

export async function updateProfileWithApi(
  token: string,
  input: {
    onboardingTrack?: OnboardingTrack | null;
    firstName?: string;
    lastName?: string;
    username?: string;
    email?: string;
    avatar?: string | null;
  },
): Promise<User> {
  const body: Record<string, unknown> = {};
  if (input.onboardingTrack !== undefined) body.onboarding_track = input.onboardingTrack;
  if (input.firstName !== undefined) body.first_name = input.firstName;
  if (input.lastName !== undefined) body.last_name = input.lastName;
  if (input.username !== undefined) body.username = input.username;
  if (input.email !== undefined) body.email = input.email;
  if (input.avatar !== undefined) body.avatar = input.avatar;

  const response = await apiRequest<{ data: ApiUser } | ApiUser>("/user/profile", {
    method: "PUT",
    token,
    body,
  });
  const user = "data" in response && response.data ? response.data : (response as ApiUser);
  return mapAuthUser(user);
}
