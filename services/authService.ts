import { apiRequest, clearAuthToken, setAuthToken } from './api';

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface UserProfile {
  id: number;
  firstname: string;
  surname: string;
  name: string;
  email: string;
  username?: string | null;
  phone_number?: string | null;
  country_code?: string | null;
  preferred_language?: string | null;
  date_of_birth?: string | null;
  avatar_url?: string | null;
  email_verified?: boolean;
}

export interface SignUpPayload {
  fullname?: string;
  surname?: string;
  firstname?: string;
  username?: string;
  email: string;
  country_code: string;
  phone_number: string;
  preferred_language: string;
  date_of_birth: string;
  password?: string;
}

export interface FamilySignupPayload {
  signup_token: string;
  family_size: number;
  role_in_family: string;
  family_space_name: string;
  priorities: string[];
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });
  await setAuthToken(res.access_token);
  return res;
}

export async function logout(): Promise<void> {
  await clearAuthToken();
}

export async function signup(payload: SignUpPayload) {
  return apiRequest<{ message: string; user_id: number; signup_token: string }>(
    '/auth/signup',
    {
      method: 'POST',
      body: payload,
      skipAuth: true,
    },
  );
}

export async function signupFamily(payload: FamilySignupPayload) {
  return apiRequest<{
    message: string;
    family_space_id: number;
    family_space_name: string;
  }>('/auth/signup/family', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
}

export async function verifyOtp(email: string, otp: string) {
  return apiRequest<{ message: string }>('/auth/verify-otp', {
    method: 'POST',
    body: { email, otp },
    skipAuth: true,
  });
}

export async function resendOtp(email: string) {
  return apiRequest<{ message: string }>('/auth/resend-otp', {
    method: 'POST',
    body: { email },
    skipAuth: true,
  });
}

export async function forgotPassword(email: string) {
  return apiRequest<{ message: string; email: string }>(
    '/auth/forgot-password',
    {
      method: 'POST',
      body: { email },
      skipAuth: true,
    },
  );
}

export async function verifyResetOtp(email: string, otp: string) {
  return apiRequest<{ message: string; reset_token: string }>('/auth/verify-reset-otp', {
    method: 'POST',
    body: { email, otp },
    skipAuth: true,
  });
}

export async function resetPassword(
  email: string,
  reset_token: string,
  new_password: string,
) {
  return apiRequest<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: { email, reset_token, new_password },
    skipAuth: true,
  });
}

export async function getMe(): Promise<UserProfile> {
  return apiRequest<UserProfile>('/auth/me');
}

export async function updateProfile(payload: {
  firstname?: string;
  surname?: string;
  username?: string;
  phone_number?: string;
  country_code?: string;
  preferred_language?: string;
  date_of_birth?: string;
}): Promise<UserProfile> {
  return apiRequest<UserProfile>('/users/me', {
    method: 'PUT',
    body: payload,
  });
}

export async function uploadAvatar(file: {
  uri: string;
  name?: string;
  type?: string;
}): Promise<UserProfile> {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name || 'avatar.jpg',
    type: file.type || 'image/jpeg',
  } as any);
  return apiRequest<UserProfile>('/users/me/avatar', {
    method: 'POST',
    body: formData,
  });
}

export async function changePassword(current_password: string, new_password: string) {
  return apiRequest<{ message: string }>('/users/me/change-password', {
    method: 'POST',
    body: { current_password, new_password },
  });
}

export async function deleteAccount(password: string) {
  return apiRequest<void>('/users/me', {
    method: 'DELETE',
    body: { password },
  });
}
