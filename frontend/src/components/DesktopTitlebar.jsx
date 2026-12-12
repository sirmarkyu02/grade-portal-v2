import React, { useState, useEffect, useCallback } from 'react';
import { FolderOpen, HardDrive, RefreshCw, Cloud, GraduationCap } from 'lucide-react';
import { useUiTheme } from '../context/UiThemeContext';
import toast from 'react-hot-toast';

export default function DesktopTitlebar() {
  const api = typeof window !== 'undefined' ? window.desktopAPI : null;
  const isDesktop = Boolean(api?.isDesktop);
  const { isModern } = useUiTheme();

  const [info, setInfo] = useState(null);
  const [reloading, setReloading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const refreshInfo = useCallback(async () => {
    if (!api?.getInfo) return;
    try {
      const data = await api.getInfo();
      setInfo(data);
    } catch {}
  }, [api]);

  useEffect(() => {
    if (!isDesktop) return;
    let active = true;
    document.documentElement.classList.add('is-desktop-app');
    api.getInfo?.().then((data) => {
      if (active) setInfo(data);
    }).catch(() => {});

    const offStatus = api.onStatusUpdate?.((payload) => {
      setInfo(prev => ({ ...(prev || {}), ...payload }));
    });
    const onGradesSynced = () => refreshInfo();
    window.addEventListener('grades-synced', onGradesSynced);

    return () => {
      active = false;
      document.documentElement.classList.remove('is-desktop-app');
      if (typeof offStatus === 'function') offStatus();
      window.removeEventListener('grades-synced', onGradesSynced);
    };
  }, [isDesktop, api, refreshInfo]);

  useEffect(() => {
    if (!isDesktop || !api?.setTitlebarTheme) return;
    api.setTitlebarTheme({
      color: '#00000000',
      symbolColor: isModern ? '#334155' : '#4b4565'
    }).catch(() => {});
  }, [isDesktop, api, isModern]);

  if (!isDesktop) return null;

  const handleOpenGrades = async () => {
    const res = await api.openGradesFolder();
    if (res && !res.ok && res.error) toast.error(res.error);
  };

  const handleChooseWorkspace = async () => {
    const res = await api.chooseDataFolder();
    if (res && !res.canceled && res.ok === false) {
      toast.error(res.error || 'Could not change workspace folder.');
    }
  };

  const handleSyncCloud = async () => {
    if (syncing || !api.syncCloud) return;
    setSyncing(true);
    try {
      const res = await api.syncCloud();
      setInfo(prev => ({ ...(prev || {}), ...res }));
      if (res?.ok) {
        window.dispatchEvent(new CustomEvent('grades-synced'));
        toast.success(`Cloud synced: ${res.totalStudents ?? 0} students • ${res.teachersCount ?? 0} teachers`);
      } else {
        toast.error(res?.error || 'Cloud server unreachable — check your internet connection.');
      }
    } catch {
      toast.error('Cloud sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleReload = async () => {
    if (reloading) return;
    setReloading(true);
    try {
      const res = await api.reloadData();
      if (res?.ok) {
        setInfo(prev => ({ ...(prev || {}), ...res }));
        window.dispatchEvent(new CustomEvent('grades-synced'));
        toast.success(`Reloaded ${res.filesLoaded ?? 0} sheets (${res.totalStudents ?? 0} students)`);
      }
    } catch {
      toast.error('Failed to reload workbooks.');
    } finally {
      setReloading(false);
    }
  };

  const cloudOnline = Boolean(info?.cloudOnline);
  const bgSyncing = Boolean(info?.cloudSyncing) || syncing;

  return (
    <header className="desktop-titlebar" role="banner" aria-label="Desktop Title Bar">
      <div className="desktop-titlebar-left">
        <div className="desktop-app-badge">
          <GraduationCap size={13} color="#ffffff" />
        </div>
        <span className="desktop-app-name">Grade Portal v2</span>
        <span className="desktop-edition-chip">Desktop</span>
        <span
          className="desktop-status-pill"
          title={
            info
              ? `${cloudOnline ? 'Connected to Cloud' : bgSyncing ? 'Syncing with Cloud Server...' : 'Offline Mode'} (${info.cloudUrl || 'Cloud'})\nWorkspace: ${info.dataDir || ''}`
              : 'Connecting...'
          }
        >
          <span className={`desktop-status-dot ${cloudOnline ? '' : 'offline'}`} />
          <span>
            {info
              ? `${info.totalStudents ?? 0} Students • ${info.teachersCount ?? 0} Teachers • ${cloudOnline ? 'Cloud' : (bgSyncing ? 'Syncing...' : 'Local')}`
              : 'Connecting...'}
          </span>
        </span>
      </div>

      <div className="desktop-titlebar-actions">
        <button
          type="button"
          className="desktop-titlebar-btn accent"
          onClick={handleSyncCloud}
          disabled={syncing}
          title="Connect to internet & pull latest teachers, students, and grade sheets"
        >
          <Cloud size={13} className={syncing ? 'spin' : ''} />
          <span>{syncing ? 'Syncing...' : 'Sync Cloud'}</span>
        </button>

        <button
          type="button"
          className="desktop-titlebar-btn"
          onClick={handleOpenGrades}
          title={info?.gradesDir ? `Open Grades Folder (${info.gradesDir})` : 'Open Grades Folder'}
        >
          <FolderOpen size={13} />
          <span>Grades Folder</span>
        </button>

        <button
          type="button"
          className="desktop-titlebar-btn"
          onClick={handleChooseWorkspace}
          title={info?.dataDir ? `Current Workspace: ${info.dataDir}\nClick to switch folder` : 'Switch Workspace Folder'}
        >
          <HardDrive size={13} />
          <span>Workspace</span>
        </button>

        <button
          type="button"
          className="desktop-titlebar-btn"
          onClick={handleReload}
          disabled={reloading}
          title="Reload Excel workbooks from disk"
        >
          <RefreshCw size={13} className={reloading ? 'spin' : ''} />
          <span>{reloading ? 'Reloading...' : 'Reload'}</span>
        </button>
      </div>
    </header>
  );
}
