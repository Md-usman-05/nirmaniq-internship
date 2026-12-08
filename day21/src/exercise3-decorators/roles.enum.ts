export enum Role {
  SA = 'SA',   // Super Admin
  TA = 'TA',   // Tenant Admin
  PD = 'PD',   // Project Director
  CXO = 'CXO', // Executive
  PM = 'PM',   // Project Manager
  PE = 'PE',   // Project Engineer
  SE = 'SE',   // Site Engineer
}

export const ROLE_HIERARCHY: Record<Role, number> = {
  [Role.SA]: 7,
  [Role.TA]: 6,
  [Role.PD]: 5,
  [Role.CXO]: 4,
  [Role.PM]: 3,
  [Role.PE]: 2,
  [Role.SE]: 1,
};

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  tenantId: string;
}