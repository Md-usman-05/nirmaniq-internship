'use client';

import type { FloorItem } from '@cpt/types';
import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import * as tus from 'tus-js-client';
import { Button, Label, ProgressBar } from '@/components/ui/primitives';
import { API_BASE_URL } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';

export function TusPhotoUploader({
  projectId,
  floors,
  onUploaded,
}: {
  projectId: string;
  floors: FloorItem[];
  onUploaded: () => void;
}) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const uploadRef = useRef<tus.Upload | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [floorId, setFloorId] = useState('');
  const [pct, setPct] = useState(0);
  const [state, setState] = useState<'idle' | 'uploading' | 'paused'>('idle');

  const startUpload = () => {
    if (!file || !accessToken) return;
    const metadata: Record<string, string> = {
      filename: file.name,
      filetype: file.type || 'application/octet-stream',
      projectId,
    };
    if (floorId) metadata.floorId = floorId;

    const upload = new tus.Upload(file, {
      endpoint: `${API_BASE_URL}/files`,
      retryDelays: [0, 1000, 3000],
      headers: { Authorization: `Bearer ${accessToken}` },
      metadata,
      onError: (err) => {
        setState('idle');
        toast.error(`Upload failed: ${err.message}`);
      },
      onProgress: (sent, total) => {
        setPct(total > 0 ? Math.round((sent / total) * 100) : 0);
      },
      onSuccess: () => {
        setPct(100);
        setState('idle');
        setFile(null);
        uploadRef.current = null;
        toast.success('Photo uploaded via tus.io — BullMQ processing queued!');
        onUploaded();
      },
    });

    uploadRef.current = upload;
    setState('uploading');
    upload.start();
  };

  const pauseUpload = () => {
    uploadRef.current?.abort();
    setState('paused');
  };

  const resumeUpload = () => {
    setState('uploading');
    uploadRef.current?.start();
  };

  return (
    <div className="space-y-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="tus-file">Site Photo / Inspection PDF (max 10 MB)</Label>
          <input
            id="tus-file"
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setPct(0);
            }}
            className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:font-semibold file:text-blue-700"
          />
        </div>
        <div>
          <Label htmlFor="tus-floor">Tag Floor (optional)</Label>
          <select
            id="tus-floor"
            value={floorId}
            onChange={(e) => setFloorId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="">General Site Photo</option>
            {floors.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.progress}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {pct > 0 && (
        <div className="space-y-1">
          <ProgressBar value={pct} />
          <p className="text-xs text-slate-500">{pct}% uploaded via tus.io</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {state === 'idle' && (
          <Button size="sm" disabled={!file} onClick={startUpload}>
            <Upload className="h-3.5 w-3.5" /> Start Resumable Upload
          </Button>
        )}
        {state === 'uploading' && (
          <Button size="sm" variant="outline" onClick={pauseUpload}>
            Pause
          </Button>
        )}
        {state === 'paused' && (
          <Button size="sm" onClick={resumeUpload}>
            Resume
          </Button>
        )}
      </div>
    </div>
  );
}
