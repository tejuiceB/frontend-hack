import { create } from 'zustand';

import type { ParentConsentStatus, ParentStudent } from '@/services/consentApi';

export interface PendingParentClaim {
  readonly studentUid: string;
  readonly studentName: string;
  readonly inviteCode: string;
  readonly consentStatus: ParentConsentStatus;
  readonly studentAge?: number | null;
  readonly adultMonitoringEnabled?: boolean;
}

export interface ParentSessionState {
  readonly idToken: string;
  readonly parentName: string;
  readonly parentEmail: string;
  readonly parentPhone: string;
  readonly inviteCode: string;
  readonly pendingClaim: PendingParentClaim | null;
  readonly students: readonly ParentStudent[];
  readonly selectedStudentIndex: number;
  setAuthSession: (payload: {
    readonly idToken: string;
    readonly parentName: string;
    readonly parentEmail: string;
    readonly parentPhone: string;
    readonly inviteCode: string;
  }) => void;
  setPendingClaim: (claim: PendingParentClaim | null) => void;
  setStudents: (students: readonly ParentStudent[]) => void;
  setSelectedStudentIndex: (idx: number) => void;
  clearParentSession: () => void;
}

export const useParentSessionStore = create<ParentSessionState>((set) => ({
  idToken: '',
  parentName: '',
  parentEmail: '',
  parentPhone: '',
  inviteCode: '',
  pendingClaim: null,
  students: [],
  selectedStudentIndex: 0,

  setAuthSession: (payload) =>
    set({
      idToken: payload.idToken,
      parentName: payload.parentName,
      parentEmail: payload.parentEmail,
      parentPhone: payload.parentPhone,
      inviteCode: payload.inviteCode,
    }),

  setPendingClaim: (claim) => set({ pendingClaim: claim }),

  setStudents: (students) => set({ students }),

  setSelectedStudentIndex: (idx) => set({ selectedStudentIndex: idx }),

  clearParentSession: () =>
    set({
      idToken: '',
      parentName: '',
      parentEmail: '',
      parentPhone: '',
      inviteCode: '',
      pendingClaim: null,
      students: [],
      selectedStudentIndex: 0,
    }),
}));
