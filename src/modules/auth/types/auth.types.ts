import { UserRole } from '@prisma/client';

export interface JwtPayload {
  id: string;
  username: string;
  role: UserRole;
  realName: string;
}

export interface LoginResult {
  accessToken: string;
  user: UserInfo;
}

export interface UserInfo {
  id: string;
  username: string;
  realName: string;
  phone: string | null;
  email: string | null;
  role: UserRole;
  department: string | null;
  avatar: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}
