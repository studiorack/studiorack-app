import type { InstallProgress } from '@open-audio-stack/core';

export function progressText(progress: InstallProgress | null): string {
  if (progress?.stage === 'verify') return 'Verifying...';
  if (progress?.stage !== 'download' || !progress.received || !progress.total) return 'Installing...';
  return `Downloading ${Math.min(100, Math.floor((progress.received / progress.total) * 100))}%`;
}
