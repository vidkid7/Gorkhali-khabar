export type UserRole = "ADMIN" | "EDITOR" | "AUTHOR" | "READER";

export interface AppUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: UserRole;
  email_verified: string | null;
  session_version: number;
}

export interface AppSession {
  user: AppUser;
}
