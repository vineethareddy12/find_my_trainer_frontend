import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Trash2, Video } from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FileUpload,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
  VideoPlayer,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { uploadService } from '../../../shared/services/uploadService';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

interface TrainerSkillOption {
  id: string;
  skillName: string;
}

interface DemoVideoRow {
  id: string;
  trainerSkillId: string;
  skillName: string;
  title: string;
  description: string | null;
  videoUrl: string;
  durationSeconds: number | null;
  reviewStatus: string;
  reviewNotes: string | null;
}

export const TrainerDemosPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [replacingDemo, setReplacingDemo] = useState<DemoVideoRow | null>(null);
  const [trainerSkillId, setTrainerSkillId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [storageKey, setStorageKey] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadedName, setUploadedName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DemoVideoRow | null>(null);

  const skillsQuery = useQuery({
    queryKey: ['trainer', 'skills'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerSkillOption[]>>('/trainer/skills');
      return res.data.data;
    },
  });

  const demosQuery = useQuery({
    queryKey: ['trainer', 'demos'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<DemoVideoRow[]>>('/trainer/demos');
      return res.data.data;
    },
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trainer', 'demos'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'skills'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
    ]);
  };

  const handleVideoFile = async (file: File) => {
    try {
      setUploadingVideo(true);
      const res = await uploadService.uploadVideo(file);
      setVideoUrl(res.url);
      setStorageKey(res.storageKey);
      setUploadedName(res.fileName);
      showToast('Video uploaded — save to submit for review', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Video upload failed'), 'error');
    } finally {
      setUploadingVideo(false);
    }
  };

  const saveDemoMutation = useMutation({
    mutationFn: async () => {
      if (replacingDemo) {
        const res = await apiClient.patch(`/trainer/demos/${replacingDemo.id}`, {
          title,
          description: description || null,
          videoUrl,
          storageKey: storageKey || null,
        });
        return res.data;
      }
      const res = await apiClient.post('/trainer/demos', {
        trainerSkillId,
        title,
        description: description || null,
        videoUrl,
        storageKey: storageKey || null,
      });
      return res.data;
    },
    onSuccess: () => {
      showToast(
        replacingDemo ? 'Demo updated and queued for review' : 'Demo uploaded for Admin review',
        'success',
      );
      setModalOpen(false);
      refresh();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/demos/${id}`),
    onSuccess: () => {
      showToast('Demo video deleted', 'success');
      setDeleteTarget(null);
      refresh();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Demo Videos"
        description="Upload a dedicated demonstration video for each skill so Admin can verify teaching quality."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'Demo Videos' }]}
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            disabled={(skillsQuery.data?.length ?? 0) === 0}
            onClick={() => {
              setReplacingDemo(null);
              setTrainerSkillId(skillsQuery.data?.[0]?.id || '');
              setTitle('');
              setDescription('');
              setVideoUrl('');
              setStorageKey('');
              setUploadedName('');
              setModalOpen(true);
            }}
          >
            Upload Demo Video
          </Button>
        }
      />

      {demosQuery.isLoading ? (
        <LoadingSkeleton rows={3} variant="card" />
      ) : demosQuery.error ? (
        <ErrorState
          message={getApiErrorMessage(demosQuery.error)}
          onRetry={() => demosQuery.refetch()}
        />
      ) : (demosQuery.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Video className="h-6 w-6" />}
          title="No demo videos uploaded"
          description={
            (skillsQuery.data?.length ?? 0) === 0
              ? 'First add a skill under My Skills, then upload a demo video for it.'
              : 'Upload your first skill demonstration video for Admin review.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(demosQuery.data ?? []).map((demo) => (
            <div
              key={demo.id}
              className="rounded-card border border-brand-border bg-white p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-brand-primary uppercase">
                    {demo.skillName}
                  </p>
                  <h3 className="text-base font-semibold text-brand-text truncate">{demo.title}</h3>
                </div>
                <StatusBadge status={demo.reviewStatus} />
              </div>

              <VideoPlayer src={demo.videoUrl} title={demo.title} />

              {demo.description && <p className="text-xs text-brand-muted">{demo.description}</p>}

              {demo.reviewNotes && (
                <p className="text-xs text-[#B91C1C] bg-[#FEE2E2]/60 border border-[#FECACA] rounded-control p-2.5">
                  Admin Feedback: {demo.reviewNotes}
                </p>
              )}

              <div className="pt-2 border-t border-brand-border flex flex-col sm:flex-row gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setReplacingDemo(demo);
                    setTrainerSkillId(demo.trainerSkillId);
                    setTitle(demo.title);
                    setDescription(demo.description || '');
                    setVideoUrl(demo.videoUrl);
                    setStorageKey('');
                    setUploadedName('');
                    setModalOpen(true);
                  }}
                >
                  Replace / Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                  onClick={() => setDeleteTarget(demo)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={replacingDemo ? `Update Demo: ${replacingDemo.skillName}` : 'Upload Skill Demo Video'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              onClick={() => saveDemoMutation.mutate()}
              loading={saveDemoMutation.isPending}
              disabled={!title.trim() || !videoUrl.trim() || uploadingVideo}
              className="w-full sm:w-auto"
            >
              Submit Demo
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          {!replacingDemo && (
            <Select
              label="Mapped Skill"
              required
              value={trainerSkillId}
              onChange={(e) => setTrainerSkillId(e.target.value)}
              options={(skillsQuery.data ?? []).map((s) => ({
                label: s.skillName,
                value: s.id,
              }))}
            />
          )}
          <Input
            label="Demo Video Title"
            required
            placeholder="e.g. Spring Boot REST Microservices Architecture Walkthrough"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            label="Video Description"
            placeholder="Outline what learners will see in this demo..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <FileUpload
            label="Upload Video File (MP4 / WebM)"
            accept="video/mp4,video/webm,video/quicktime"
            fileName={uploadedName || (videoUrl ? 'Video attached' : undefined)}
            helperText="Max 100 MB (stored in configured Cloudinary or local storage)"
            onFileSelect={handleVideoFile}
          />
          {uploadingVideo && <p className="text-xs text-brand-primary">Uploading video...</p>}
          <Input
            label="Or Paste Video URL"
            placeholder="https://..."
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete Demo Video"
        message={`Delete "${deleteTarget?.title}"?`}
      />
    </div>
  );
};
