import { ObjectId } from 'mongodb';
import { RequestStatus, Attachment, StatusTransition } from '@escoramento/contracts';

export interface RequestDocument {
  _id?: ObjectId;
  requestId: string;
  protocol: string;
  consultationTokenHash: string;
  status: RequestStatus;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  description: string;
  attachments: Attachment[];
  createdAt: Date;
  updatedAt: Date;
  statusHistory: StatusTransition[];
}

export const REQUEST_STATUSES = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'CANCELLED'] as const;
export type RequestStatusType = typeof REQUEST_STATUSES[number];

export const VALID_TRANSITIONS: Record<RequestStatusType, RequestStatusType[]> = {
  PENDING: ['UNDER_REVIEW', 'CANCELLED'],
  UNDER_REVIEW: ['APPROVED', 'CANCELLED'],
  APPROVED: [],
  CANCELLED: [],
};

export function isValidTransition(from: RequestStatusType, to: RequestStatusType): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}
