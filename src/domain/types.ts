export interface Participant {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
}

export interface Expense {
  id: string;
  name: string;
  amount: number;
  paidBy: string; // participantId
  sharedBy: string[]; // participantIds
  createdAt?: string;
  currency?: string;
}

export interface Event {
  id: string;
  name: string;
  participants: Participant[];
  expenses: Expense[];
}

export interface ParticipantBalance {
  participantId: string;
  paid: number;
  share: number;
  net: number; // paid - share
}

export interface SettlementTransaction {
  from: string; // debtor id
  to: string; // creditor id
  amount: number;
}
