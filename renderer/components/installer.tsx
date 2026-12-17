import { useState } from 'react';
import styles from '../styles/components/download.module.css';
import type { InstallProgress, PackageInterface, PackageVersion, RegistryType } from '@open-audio-stack/core';
import { progressText } from '../lib/progress';

type InstallerProps = {
  pkg: PackageInterface;
  pkgVersion: PackageVersion;
  type: RegistryType;
};

const Installer = ({ pkg, pkgVersion, type }: InstallerProps) => {
  const [isDisabled, setDisabled] = useState(false);
  const [installed, setInstalled] = useState(pkgVersion.installed === true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<InstallProgress | null>(null);

  const run = async (operation: 'install' | 'uninstall') => {
    if (typeof window === 'undefined' || !window.electronAPI) return;
    setDisabled(true);
    setError(null);
    setProgress(null);
    const stopListening = window.electronAPI.onInstallProgress((update: InstallProgress) => {
      if (update.slug === pkg.slug) setProgress(update);
    });
    try {
      const pkgResponse: PackageVersion = await window.electronAPI[operation](type, pkg);
      // Trust the response rather than assuming success: the main process returns the
      // package's real installed state.
      setInstalled(pkgResponse?.installed === true);
    } catch (err) {
      // e.g. admin prompt cancelled, hash mismatch, offline, permission denied.
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      stopListening();
      setDisabled(false);
    }
  };

  return (
    <span className={styles.installer}>
      {!installed ? (
        <button className={`button ${styles.installButton}`} onClick={() => run('install')} disabled={isDisabled}>
          {isDisabled ? progressText(progress) : 'Install'}
        </button>
      ) : (
        <button className={`button ${styles.installButton}`} onClick={() => run('uninstall')} disabled={isDisabled}>
          Uninstall
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </span>
  );
};

export default Installer;
