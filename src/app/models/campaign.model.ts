export interface CampaignResponse {
  ok: boolean;
  data: CampaignProgress | null;
}

export interface CampaignProgress {
  running: boolean;
  paused: boolean;
  cancelled: boolean;

  status: string;

  totalUsers: number;
  processed: number;
  pending: number;
  sent: number;
  failed: number;

  progress: CampaignProgressInfo;

  statistics: CampaignStatistics;

  currentUser: CampaignCurrentUser | null;

  logs: CampaignLog[];
  
  participants: CampaignParticipant[];
}

export interface CampaignProgressInfo {
  percent: number;

  progressText: string;

  currentStep: string;

  currentEmail: string | null;

  currentUserName: string | null;

  currentTicketCount: number;

  remainingUsers: number;

  estimatedRemaining: string | null;

  elapsed: string | null;
}

export interface CampaignStatistics {
  averageTime: number;

  fastest: number;

  slowest: number;

  emailsPerMinute: number;

  elapsed: string;

  estimatedRemaining: string;

  startedTimestamp: number;

  finishedTimestamp: number | null;
}

export interface CampaignCurrentUser {
  dni: string;

  name: string;

  emails: string[];

  tickets: number;

  startedAt: string;

  finishedAt: string | null;

  elapsed: number;
}

export interface CampaignLog {
  id: number;

  time: string;

  type: string;

  title: string;

  message: string;

  extra?: any;
}

export interface CampaignParticipant {

  dni: string;

  name: string;

  emails: string[];

  tickets: number;

  status: string;

  startedAt: string;

  finishedAt: string | null;

  elapsed: number;

  error: string | null;

}