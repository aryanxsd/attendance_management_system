export type Role =
  | "STUDENT"
  | "TRAINER"
  | "INSTITUTION"
  | "PROGRAMME_MANAGER"
  | "MONITORING_OFFICER";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  institutionId: string | null;
  institution?: { id: string; name: string } | null;
}
