
export enum ProcessingStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface EnhancedImage {
  id: string;
  name: string;
  originalUrl: string;
  enhancedUrl?: string;
  status: ProcessingStatus;
  error?: string;
  progress: number;
}
