export interface Organization {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  githubOrg?: string;
  ownerId: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OrganizationMember {
  userId: string;
  organizationId: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
}
