const DETAILS = [
  'email_verified',
  'avatar_url',
  'phone_number',
  'preferred_language',
  'date_of_birth',
];

/** How many of these details the profile has. */
export function profileProgress(profile: any) {
  return {
    done: DETAILS.filter(key => !!profile?.[key]).length,
    total: DETAILS.length,
  };
}
