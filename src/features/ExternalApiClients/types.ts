export type Client = {
  id: number;
  clientId: string;
  name: string | null;
  organizationId: number;
  organizationInn: string;
  isActive: boolean;
  createdAt: string;
  lastUsedAt: string | null;
};

export type ClientQuery = {
  pageNumber: number;
  pageSize: number;
  organizationId?: number;
  isActive?: boolean;
  search?: string;
};

export type CreateClient = {
  organizationId: number;
  name?: string;
  clientId?: string;
  clientSecret?: string;
  isActive: boolean;
  permissions: string[];
};

export type Credentials = { clientId: string; clientSecret: string };
export type Organization = { id: number; inn: string; name: string };
export type Permission = { name: string; title?: string };
