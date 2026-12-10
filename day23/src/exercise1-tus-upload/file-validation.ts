import { extname } from 'node:path';

export type EvidenceCategory = 'video' | 'evidence';

interface ValidationRule {
  category: EvidenceCategory;
  extensions: string[];
  maxSizeBytes: number;
}

const MB = 1024 * 1024;

const ALLOWED_MIME_RULES: Record<string, ValidationRule> = {
  // Video evidence: 15 MB max
  'video/mp4': {
    category: 'video',
    extensions: ['.mp4'],
    maxSizeBytes: 15 * MB,
  },
  'video/webm': {
    category: 'video',
    extensions: ['.webm'],
    maxSizeBytes: 15 * MB,
  },
  // Photo / Document evidence: 10 MB max
  'image/jpeg': {
    category: 'evidence',
    extensions: ['.jpg', '.jpeg'],
    maxSizeBytes: 10 * MB,
  },
  'image/png': {
    category: 'evidence',
    extensions: ['.png'],
    maxSizeBytes: 10 * MB,
  },
  'application/pdf': {
    category: 'evidence',
    extensions: ['.pdf'],
    maxSizeBytes: 10 * MB,
  },
};

export interface ValidatedFileInfo {
  originalName: string;
  mimeType: string;
  extension: string;
  category: EvidenceCategory;
  sizeBytes: number;
}

export function validateUploadMetadata(
  metadata: Record<string, string | null> | undefined,
  sizeBytes: number | null | undefined,
): ValidatedFileInfo {
  const originalName = metadata?.filename?.trim() ?? '';
  const mimeType = metadata?.filetype?.trim().toLowerCase() ?? '';

  if (!originalName || !mimeType) {
    throw {
      status_code: 400,
      body: JSON.stringify({
        statusCode: 400,
        error: 'Upload-Metadata must include both filename and filetype.',
      }),
    };
  }

  const rule = ALLOWED_MIME_RULES[mimeType];
  if (!rule) {
    throw {
      status_code: 415,
      body: JSON.stringify({
        statusCode: 415,
        error: `Unsupported MIME type "${mimeType}". Allowed: ${Object.keys(ALLOWED_MIME_RULES).join(', ')}.`,
      }),
    };
  }

  const extension = extname(originalName).toLowerCase();
  if (!extension || !rule.extensions.includes(extension)) {
    throw {
      status_code: 415,
      body: JSON.stringify({
        statusCode: 415,
        error: `Extension "${extension || 'none'}" does not match MIME type "${mimeType}". Expected: ${rule.extensions.join(', ')}.`,
      }),
    };
  }

  if (sizeBytes === null || sizeBytes === undefined || sizeBytes <= 0) {
    throw {
      status_code: 400,
      body: JSON.stringify({
        statusCode: 400,
        error: 'Upload-Length must be a positive integer.',
      }),
    };
  }

  if (sizeBytes > rule.maxSizeBytes) {
    const limitMb = rule.maxSizeBytes / MB;
    throw {
      status_code: 413,
      body: JSON.stringify({
        statusCode: 413,
        error: `File too large (${(sizeBytes / MB).toFixed(2)} MB). Max allowed for ${rule.category} is ${limitMb} MB.`,
      }),
    };
  }

  return {
    originalName,
    mimeType,
    extension,
    category: rule.category,
    sizeBytes,
  };
}