import { apiClient } from './apiClient';
import { ApiSuccessResponse } from '../types/api.types';

export interface UploadedFileResult {
  url: string;
  storageKey: string;
  provider: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

async function uploadMultipart(endpoint: string, file: File): Promise<UploadedFileResult> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<ApiSuccessResponse<UploadedFileResult>>(endpoint, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export const uploadService = {
  uploadImage: (file: File) => uploadMultipart('/uploads/image', file),
  uploadDocument: (file: File) => uploadMultipart('/uploads/document', file),
  uploadVideo: (file: File) => uploadMultipart('/uploads/video', file),
};
