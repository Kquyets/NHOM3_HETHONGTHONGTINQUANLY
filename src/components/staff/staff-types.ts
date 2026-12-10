export type PropertyAssignment = {
  memberId: string;
  propertyId: string;
  propertyName: string;
  status: string;
  createdAt: string;
};

export type StaffMember = {
  userId: string;
  fullName: string | null;
  email: string;
  phone: string | null;
  assignments: PropertyAssignment[];
};

export type PropertyOption = {
  id: string;
  name: string;
};

export type CreatedAccountInfo = {
  fullName: string;
  phone: string;
  password?: string;
  properties: string[];
  isNewUser: boolean;
};
