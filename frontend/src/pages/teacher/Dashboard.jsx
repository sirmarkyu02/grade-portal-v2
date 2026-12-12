import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Upload, Download, Edit3, Save, X, Search, RotateCcw, Eye, Users, Settings, Activity, Award, Printer, FileSpreadsheet, ChevronDown, Sliders, Cloud, CloudUpload, CloudDownload, AlertTriangle, RefreshCw, ExternalLink, Trash2, Clock, Server, Laptop, ArrowRight, ShieldCheck } from 'lucide-react';
import { AppLayout, PageHeader, GradePill, StatusBadge, EmptyState, LoadingSpinner, Modal, DropdownMenu, DropdownItem, DropdownDivider, DropdownHeader } from '../../components/Layout';
import api from '../../api';
import toast from 'react-hot-toast';
import { useDropzone } from 'react-dropzone';

const isAttTermMatch = (recordTerm, selectedTerm) => {
  if (!recordTerm) return true;
  const rt = String(recordTerm).trim().toUpperCase();
  const st = String(selectedTerm || '').trim().toUpperCase();
  if (rt === st) return true;
  const tNum = st.match(/^TERM\s*(\d+)$/);
  if (tNum && rt === `T${tNum[1]}`) return true;
  return false;
};

// ─── Teacher Delete Class Modal ──────────────────────────────────────────────
function TeacherDeleteClassModal({ classInfo, onClose, onSuccess }) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const presetReasons = [
    'Duplicate section sheet',
    'Incorrect curriculum/strand uploaded',
    'Class re-assigned to another teacher',
    'Subject merged with another section',
    'Testing / Demo sheet'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please specify a reason for this deletion request.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post(`/teacher/classes/${encodeURIComponent(classInfo.fileName)}/request-delete`, {
        reason: reason.trim()
      });
      toast.success(res.data?.message || 'Deletion request submitted for Admin approval!');
      if (onSuccess) onSuccess(res.data?.request);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit deletion request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Request Class Deletion" size="md">
      <form onSubmit={handleSubmit} style={{ padding: '4px 0' }}>
        {/* Warning & Info Notice */}
        <div style={{
          padding: 16,
          background: 'rgba(239, 68, 68, 0.08)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          borderRadius: 12,
          marginBottom: 20,
          display: 'flex',
          gap: 14,
          alignItems: 'flex-start'
        }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'rgba(239, 68, 68, 0.15)',
            color: '#ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Trash2 size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#991b1b', marginBottom: 4 }}>
              Admin Approval Required
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#7f1d1d', lineHeight: 1.5 }}>
              All subject and class deletions require Administrator verification before files and student grades are removed from the system.
            </div>
          </div>
        </div>

        {/* Target Class Card */}
        <div style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '14px 16px',
          marginBottom: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          fontSize: '0.85rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)' }}>Subject / Course:</span>
            <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{classInfo.subject || classInfo.fileName?.replace('.xlsx', '')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)' }}>Section & Level:</span>
            <span style={{ fontWeight: 600 }}>{classInfo.section || '—'} {classInfo.gradeLevel ? `(${classInfo.gradeLevel})` : ''}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)' }}>Enrolled Students:</span>
            <span style={{ fontWeight: 600 }}>{classInfo.studentCount || 0} Students</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-muted)' }}>Spreadsheet File:</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{classInfo.fileName}</span>
          </div>
        </div>

        {/* Quick Reason Chips */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Quick select reason:
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {presetReasons.map((r, idx) => (
              <button
                key={idx}
                type="button"
                className={`quick-reason-chip ${reason === r ? 'selected' : ''}`}
                onClick={() => setReason(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Reason Textarea */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
            Reason for Deletion Request <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <textarea
            className="input"
            rows={3}
            placeholder="Explain why this subject or class needs to be deleted..."
            value={reason}
            onChange={e => setReason(e.target.value)}
            style={{ width: '100%', resize: 'vertical' }}
            required
          />
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
            This explanation will be provided to the Administrator for approval.
          </p>
        </div>

        {/* Footer actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
            Keep Class
          </button>
          <button
            type="submit"
            className="btn btn-danger"
            disabled={submitting || !reason.trim()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            {submitting ? <LoadingSpinner size="sm" /> : <Trash2 size={15} />}
            <span>{submitting ? 'Submitting Request...' : 'Submit Deletion Request'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Teacher View Active Deletion Request Modal ──────────────────────────────
function TeacherViewDeleteRequestModal({ classInfo, onClose, onCancelled }) {
  const [cancelling, setCancelling] = useState(false);
  const request = classInfo.deletionRequest;

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.post(`/teacher/classes/${encodeURIComponent(classInfo.fileName)}/cancel-delete-request`);
      toast.success('Deletion request cancelled successfully.');
      if (onCancelled) onCancelled();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel request.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Deletion Request Pending" size="md">
      <div style={{ padding: '4px 0' }}>
        <div style={{
          padding: 16,
          background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
          border: '1px solid #fde68a',
          borderRadius: 12,
          marginBottom: 20,
          display: 'flex',
          gap: 14,
          alignItems: 'flex-start'
        }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: '#fde68a',
            color: '#b45309',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#92400e', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>Awaiting Administrator Review</span>
              <span className="deletion-pulse-dot" />
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#b45309', lineHeight: 1.5 }}>
              You submitted a deletion request for this class on {request?.createdAt ? new Date(request.createdAt).toLocaleString() : 'recently'}. The administrator has been notified.
            </div>
          </div>
        </div>

        <div style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '14px 16px',
          marginBottom: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          fontSize: '0.85rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Subject:</span>
            <span style={{ fontWeight: 700 }}>{classInfo.subject || classInfo.fileName?.replace('.xlsx', '')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Section:</span>
            <span style={{ fontWeight: 600 }}>{classInfo.section || '—'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Status:</span>
            <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={11} /> Pending Admin Approval
            </span>
          </div>
          <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 10, marginTop: 4 }}>
            <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Your Stated Reason:</span>
            <div style={{ background: 'white', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontStyle: 'italic', color: 'var(--text-main)' }}>
              "{request?.reason || 'No reason specified'}"
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 24 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCancel}
            disabled={cancelling}
            style={{ color: '#b45309', borderColor: '#fde68a' }}
          >
            {cancelling ? <LoadingSpinner size="sm" /> : <RotateCcw size={14} />}
            <span>Cancel / Withdraw Request</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── File Drop Upload ─────────────────────────────────────────────────────────
function DropUploader({ onUpload, loading }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    maxFiles: 1,
    onDrop: acceptedFiles => { if (acceptedFiles.length > 0) onUpload(acceptedFiles[0]); }
  });
  return (
    <div {...getRootProps()} className={`dropzone ${isDragActive ? 'drag-active' : ''}`}>
      <input {...getInputProps()} />
      <div className="dropzone-icon"><Upload size={32} /></div>
      <p className="dropzone-text">{isDragActive ? 'Drop your Excel file here...' : 'Upload Grade Sheet'}</p>
      <p className="dropzone-hint">Drag & drop or click to select an .xlsx file</p>
      {loading && <LoadingSpinner />}
    </div>
  );
}

// ─── Class List ───────────────────────────────────────────────────────────────
function ClassListPage({ onSelectClass }) {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(null);
  const [cloudChecking, setCloudChecking] = useState(false);
  const [syncAllModalOpen, setSyncAllModalOpen] = useState(false);
  const [syncAllMode, setSyncAllMode] = useState('push'); // 'push' | 'pull'
  const [syncAllAuthorized, setSyncAllAuthorized] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [deletingClass, setDeletingClass] = useState(null);
  const [viewingRequestClass, setViewingRequestClass] = useState(null);

  const loadClasses = async () => {
    try {
      const res = await api.get('/teacher/classes');
      setClasses(res.data.classes || []);
    } catch { toast.error('Failed to load classes.'); }
    finally { setLoading(false); }
  };

  const checkCloudStatus = async () => {
    setCloudChecking(true);
    const t0 = performance.now();
    try {
      const res = await api.get('/sync/status');
      const latency = Math.round(performance.now() - t0);
      setCloudStatus({ ...res.data, latency });
    } catch {
      const latency = Math.round(performance.now() - t0);
      setCloudStatus({ online: false, latency, error: 'Could not reach server' });
    } finally {
      setCloudChecking(false);
    }
  };

  useEffect(() => {
    loadClasses();
    checkCloudStatus();
  }, []);

  const handleUpload = async (file) => {
    setUploadLoading(true);
    try {
      const fd = new FormData();
      fd.append('gradesFile', file);
      await api.post('/teacher/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Grade sheet uploaded successfully!');
      loadClasses();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed.');
    } finally { setUploadLoading(false); }
  };

  const handleSyncAllClasses = async () => {
    if (!syncAllAuthorized) return;
    setSyncingAll(true);
    try {
      if (syncAllMode === 'pull') {
        const res = await api.post('/sync/pull-from-cloud', {});
        toast.success(res.data.message || 'All classes pulled from AWS Cloud successfully!');
      } else {
        const res = await api.post('/sync/push-to-cloud', {});
        toast.success(res.data.message || 'All classes synchronized to AWS Cloud!');
      }
      setSyncAllModalOpen(false);
      setSyncAllAuthorized(false);
      checkCloudStatus();
      loadClasses();
      window.dispatchEvent(new CustomEvent('grades-synced'));
    } catch (err) {
      toast.error(err.response?.data?.error || `Failed to ${syncAllMode === 'pull' ? 'pull from' : 'sync with'} AWS Cloud.`);
    } finally {
      setSyncingAll(false);
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><LoadingSpinner size="lg" /></div>;

  const teacherStudentsCount = classes.reduce((acc, c) => acc + (c.studentCount || c.totalStudents || 0), 0);
  const cloudFilesCount = cloudStatus?.cloudInfo?.filesLoaded;
  const cloudStudentsCount = cloudStatus?.cloudInfo?.totalStudents;
  const hasCloudDiff = cloudStatus?.online && cloudFilesCount !== undefined && cloudFilesCount !== classes.length;

  return (
    <div className="page-content fade-in">
      {/* Teacher Welcome Banner */}
      <div style={{
        borderRadius: 24,
        background: 'linear-gradient(135deg, var(--brand-600) 0%, var(--brand-400) 100%)',
        padding: '36px 40px',
        marginBottom: 24,
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        overflow: 'hidden',
        position: 'relative',
        boxShadow: 'var(--shadow-brand)'
      }}>
        <div className="orb" style={{ width: 300, height: 300, top: -120, right: -40, opacity: 0.15, background: 'white' }} />
        <div className="orb" style={{ width: 200, height: 200, bottom: -80, left: 20, opacity: 0.1, background: 'white', animationDuration: '15s' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <p style={{ opacity: 0.9, fontSize: '0.9375rem', marginBottom: 6, fontWeight: 500, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Teacher Portal</p>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 8, letterSpacing: '-0.02em' }}>Welcome back!</h2>
          <p style={{ opacity: 0.9, fontSize: '1rem', fontWeight: 400 }}>Manage your classes, grades, and templates in one place.</p>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0, position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '3.5rem', fontWeight: 900, lineHeight: 1, textShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>{classes.length}</div>
          <div style={{ opacity: 0.9, fontSize: '1rem', fontWeight: 500, marginTop: 4 }}>Active Class{classes.length !== 1 ? 'es' : ''}</div>
        </div>
      </div>

      {/* AWS Cloud Synchronization Quick Banner */}
      <div style={{
        borderRadius: 16,
        padding: '20px 24px',
        marginBottom: 28,
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: cloudStatus?.online ? 'rgba(16, 185, 129, 0.12)' : 'rgba(100, 116, 139, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: cloudStatus?.online ? '#10b981' : 'var(--text-muted)'
            }}>
              <Cloud size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>AWS Cloud Synchronization</span>
                <span style={{
                  fontSize: '0.725rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: cloudStatus?.online ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.12)',
                  color: cloudStatus?.online ? '#059669' : '#dc2626',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}>
                  <span style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: cloudStatus?.online ? '#10b981' : '#ef4444'
                  }} />
                  {cloudChecking ? 'Pinging...' : cloudStatus?.online ? (cloudStatus.latency !== undefined ? `AWS Online (${cloudStatus.latency}ms)` : 'AWS Online') : 'AWS Offline'}
                </span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 6,
                  background: 'var(--bg-main)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)'
                }}>
                  Desktop Authority Node
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: 4 }}>
                {cloudStatus?.lastSync ? `Last synchronized: ${new Date(cloudStatus.lastSync).toLocaleString()}` : 'Never synchronized'}
                {' • '}
                <a href={cloudStatus?.cloudUrl || 'http://16.59.47.134'} target="_blank" rel="noreferrer" style={{ color: 'var(--brand-600)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  {cloudStatus?.cloudUrl || 'http://16.59.47.134'} <ExternalLink size={11} />
                </a>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={checkCloudStatus}
              disabled={cloudChecking}
              title="Ping AWS EC2 server and measure latency"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={13} className={cloudChecking ? 'spin' : ''} />
              <span>{cloudChecking ? 'Checking...' : 'Check AWS'}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { setSyncAllMode('pull'); setSyncAllAuthorized(false); setSyncAllModalOpen(true); }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              title="Download latest online edits into this offline app"
            >
              <CloudDownload size={14} style={{ color: 'var(--brand-600)' }} />
              <span>Pull from AWS</span>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => { setSyncAllMode('push'); setSyncAllAuthorized(false); setSyncAllModalOpen(true); }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              title="Push offline grade sheets and settings to AWS Cloud"
            >
              <CloudUpload size={14} />
              <span>Push to AWS</span>
            </button>
          </div>
        </div>

        {/* Visual Bidirectional Pipeline Track */}
        <div className="cloud-pipeline-diagram" style={{ margin: 0 }}>
          <div className="cloud-pipeline-node">
            <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--grad-main)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Laptop size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-main)' }}>Offline Workstation</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {classes.length} Local Grade Sheet{classes.length !== 1 ? 's' : ''} • {teacherStudentsCount} Students
              </div>
            </div>
          </div>

          <div className="cloud-pipeline-track">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="cloud-pipeline-tag">Bidirectional Sync</span>
              {hasCloudDiff && (
                <span className="badge" style={{ fontSize: '0.65rem', padding: '1px 6px', background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', fontWeight: 700 }}>
                  Cloud: {cloudFilesCount} Files ({cloudStudentsCount || 0} Students)
                </span>
              )}
            </div>
            <div className="cloud-pipeline-line" />
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              {cloudStatus?.online ? 'Encrypted REST Tunnel Ready' : 'Standby / Offline'}
            </span>
          </div>

          <div className="cloud-pipeline-node">
            <div style={{ width: 34, height: 34, borderRadius: 8, background: cloudStatus?.online ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)' : 'rgba(100, 116, 139, 0.2)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Server size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-main)' }}>AWS EC2 Cloud Hub</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {cloudFilesCount !== undefined ? `${cloudFilesCount} Files Online • ${cloudStudentsCount || 0} Students` : '16.59.47.134'}
              </div>
            </div>
          </div>
        </div>

        {/* Cloud Reconciliation Notice */}
        {hasCloudDiff && (
          <div style={{
            marginTop: 4,
            padding: '10px 14px',
            background: 'linear-gradient(135deg, rgba(239, 246, 255, 0.8) 0%, rgba(240, 253, 250, 0.8) 100%)',
            border: '1px solid #bfdbfe',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: '0.785rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1e3a8a' }}>
              <Users size={15} color="#2563eb" />
              <span>
                <strong>Cloud Roster Notice:</strong> AWS Cloud currently hosts <strong>{cloudFilesCount} classes ({cloudStudentsCount || 0} total students)</strong> compared to your <strong>{classes.length} local class sheets ({teacherStudentsCount} students)</strong>.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.72rem', padding: '3px 8px', height: 'auto', background: 'white', borderColor: '#bfdbfe', color: '#1d4ed8' }}
              onClick={() => { setSyncAllMode('pull'); setSyncAllAuthorized(false); setSyncAllModalOpen(true); }}
            >
              <CloudDownload size={11} style={{ marginRight: 4 }} />
              Pull from AWS
            </button>
          </div>
        )}
      </div>

      <div className="grid-2 teacher-dashboard-grid" style={{ alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h3 style={{ fontWeight: 800, fontSize: '1.25rem' }}>My Classes</h3>
          {classes.length === 0 ? (
            <EmptyState icon={BookOpen} title="No classes yet" description="Upload a grade sheet to get started." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {classes.map((cls, i) => {
                const isPending = cls.deletionRequest?.status === 'pending';
                return (
                  <div key={i} className={`card ${isPending ? 'pending' : ''}`} style={{
                    padding: 20,
                    cursor: 'pointer',
                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                    borderColor: isPending ? '#fde68a' : undefined,
                    background: isPending ? 'linear-gradient(180deg, #ffffff 0%, #fffdf7 100%)' : undefined
                  }} onClick={() => onSelectClass(cls)}
                    onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-lg)'}
                    onMouseLeave={e => e.currentTarget.style.boxShadow = ''}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div style={{ display: 'flex', gap: 16, minWidth: 0, flex: 1 }}>
                        <div style={{
                          width: 48,
                          height: 48,
                          borderRadius: 14,
                          background: isPending ? '#fef3c7' : 'var(--brand-50)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          color: isPending ? '#d97706' : 'var(--brand-600)'
                        }}>
                          <BookOpen size={24} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <p style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-main)', margin: 0, wordWrap: 'break-word', lineHeight: 1.3 }}>
                              {cls.subject || cls.fileName?.replace('.xlsx', '')}
                            </p>
                            {isPending && (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: '#fffbeb',
                                color: '#b45309',
                                border: '1px solid #fde68a'
                              }}>
                                <span className="deletion-pulse-dot" style={{ width: 6, height: 6 }} />
                                Pending Deletion Approval
                              </span>
                            )}
                          </div>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', fontWeight: 500, margin: '3px 0 2px 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {cls.section} • {cls.gradeLevel}
                          </p>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            Last updated: {cls.lastModified ? new Date(cls.lastModified).toLocaleDateString() : '—'}
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
                        <span className="badge" style={{ background: 'var(--brand-100)', color: 'var(--brand-700)', padding: '6px 12px' }}>{cls.studentCount} students</span>
                        {isPending ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: '#fde68a', color: '#b45309', background: '#fffbeb', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                            title="View deletion request details / Cancel"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingRequestClass(cls);
                            }}
                          >
                            <Clock size={12} />
                            <span>Pending</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            style={{ color: 'var(--text-muted)', transition: 'all 0.15s ease' }}
                            onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; }}
                            onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent'; }}
                            title="Delete Subject / Class (Requires Admin Approval)"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingClass(cls);
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                        <span style={{ color: 'var(--brand-400)', marginLeft: 2 }}>›</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="upload-section" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h3 style={{ fontWeight: 800, fontSize: '1.25rem' }}>Upload / Re-upload</h3>
          <div className="card" style={{ padding: 24, background: 'var(--brand-50)', border: '1px dashed var(--brand-300)', boxShadow: 'none' }}>
            <DropUploader onUpload={handleUpload} loading={uploadLoading} />
            <div style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--brand-100)', color: 'var(--brand-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '0.75rem', fontWeight: 700 }}>i</div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Upload a new grade sheet or re-upload an existing one with the <strong>same filename</strong> to update its records automatically.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sync All Classes Authorization Modal */}
      {syncAllModalOpen && (
        <Modal
          open={syncAllModalOpen}
          onClose={() => { if (!syncingAll) setSyncAllModalOpen(false); }}
          title={syncAllMode === 'pull' ? 'Authorize Pull from AWS Cloud (Online ➔ Offline)' : 'Authorize Push to AWS Cloud (Offline ➔ Online)'}
          size="md"
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, width: '100%' }}>
              <button className="btn btn-ghost" onClick={() => setSyncAllModalOpen(false)} disabled={syncingAll}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={!syncAllAuthorized || syncingAll}
                onClick={handleSyncAllClasses}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                {syncingAll ? (
                  <><LoadingSpinner size="sm" /> {syncAllMode === 'pull' ? 'Pulling from AWS...' : 'Synchronizing with AWS...'}</>
                ) : syncAllMode === 'pull' ? (
                  <><CloudDownload size={16} /> Authorize & Pull from AWS</>
                ) : (
                  <><CloudUpload size={16} /> Authorize & Push to AWS</>
                )}
              </button>
            </div>
          }
        >
          <div style={{ padding: '4px 0' }}>
            {/* Directional Flow Box */}
            <div className={`cloud-transfer-box ${syncAllMode}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: syncAllMode === 'push' ? 'var(--grad-main)' : 'rgba(245, 158, 11, 0.2)',
                  color: syncAllMode === 'push' ? 'white' : '#d97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {syncAllMode === 'push' ? <Laptop size={20} /> : <Server size={20} />}
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Source Origin</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {syncAllMode === 'push'
                      ? `Offline Workstation (${classes.length} classes • ${teacherStudentsCount} students)`
                      : `Live AWS EC2 Cloud (${cloudFilesCount || 0} classes • ${cloudStudentsCount || 0} students)`}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                <ArrowRight size={18} color={syncAllMode === 'push' ? 'var(--brand-600)' : '#d97706'} />
                <span style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {syncAllMode === 'push' ? 'Upload' : 'Download'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: syncAllMode === 'push' ? 'rgba(16, 185, 129, 0.2)' : 'var(--grad-main)',
                  color: syncAllMode === 'push' ? '#059669' : 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {syncAllMode === 'push' ? <Server size={20} /> : <Laptop size={20} />}
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Destination Hub</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {syncAllMode === 'push'
                      ? `Live AWS EC2 Cloud (${cloudStudentsCount || 0} students online)`
                      : `Offline Workstation (${teacherStudentsCount} students local)`}
                  </div>
                </div>
              </div>
            </div>

            <div style={{
              background: 'var(--bg-input)',
              padding: '14px 16px',
              borderRadius: 12,
              marginBottom: 18,
              fontSize: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
              border: '1px solid var(--border)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>AWS Server Endpoint:</span>
                <span style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{cloudStatus?.cloudUrl || 'http://16.59.47.134'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Connection & Latency:</span>
                {cloudChecking ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                    <LoadingSpinner size="sm" /> Measuring ping...
                  </span>
                ) : cloudStatus?.online ? (
                  <span style={{ color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                    Online {cloudStatus.latency !== undefined ? `(${cloudStatus.latency}ms)` : ''}
                  </span>
                ) : (
                  <span style={{ color: '#dc2626', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444' }} />
                    Offline / Standby
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>{syncAllMode === 'pull' ? 'Cloud Spreadsheets:' : 'Local Sheets to Transmit:'}</span>
                <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                  {syncAllMode === 'pull' && cloudStatus?.cloudInfo?.filesLoaded !== undefined
                    ? `${cloudStatus.cloudInfo.filesLoaded} Files Available on AWS`
                    : `${classes.length} Class Grade Sheet(s)`}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Safety Backup:</span>
                <span style={{ color: '#059669', fontWeight: 600, fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={13} /> Auto-archived in Grades_History/
                </span>
              </div>
            </div>

            {syncAllMode === 'pull' && (
              <div style={{ padding: '12px 16px', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 10, display: 'flex', alignItems: 'flex-start', gap: 10, color: '#92400e', fontSize: '0.8125rem', marginBottom: 16 }}>
                <AlertTriangle size={18} color="#d97706" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <strong style={{ display: 'block', marginBottom: 2 }}>Caution: Pulling Overwrites Local Excel Files</strong>
                  <span>"Pull from AWS" downloads online sheets from AWS and updates your offline local sheets. If you entered grades on this computer, use <strong>"Push to AWS"</strong> instead! (Your current files are safely backed up automatically before replacement).</span>
                </div>
              </div>
            )}

            <label style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: 14,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              cursor: 'pointer',
              marginBottom: 10
            }}>
              <input
                type="checkbox"
                checked={syncAllAuthorized}
                onChange={e => setSyncAllAuthorized(e.target.checked)}
                style={{ width: 18, height: 18, marginTop: 2, cursor: 'pointer', accentColor: 'var(--brand-600)' }}
              />
              <div style={{ fontSize: '0.85rem', lineHeight: 1.4 }}>
                <strong style={{ display: 'block', color: 'var(--text-main)', marginBottom: 2 }}>
                  {syncAllMode === 'pull'
                    ? 'I authorize pulling latest online Excel data to update my offline files'
                    : 'I authorize pushing offline grades to the online AWS server'}
                </strong>
                <span style={{ color: 'var(--text-muted)' }}>
                  {syncAllMode === 'pull'
                    ? 'I understand this will synchronize my local offline files with the master data on AWS.'
                    : 'I understand this will publish all latest local grades so students can view them online.'}
                </span>
              </div>
            </label>
          </div>
        </Modal>
      )}
      {/* Teacher Delete Class Modal */}
      {deletingClass && (
        <TeacherDeleteClassModal
          classInfo={deletingClass}
          onClose={() => setDeletingClass(null)}
          onSuccess={() => loadClasses()}
        />
      )}

      {/* Teacher View Active Deletion Request Modal */}
      {viewingRequestClass && (
        <TeacherViewDeleteRequestModal
          classInfo={viewingRequestClass}
          onClose={() => setViewingRequestClass(null)}
          onCancelled={() => loadClasses()}
        />
      )}
    </div>
  );
}

function ManageColumnsModal({ classInfo, isTermLocked, onClose, onSaved, initialMode = "table" }) {
  const [headers, setHeaders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTermTab, setActiveTermTab] = useState('Term 1');
  const [activeComponentTab, setActiveComponentTab] = useState(initialMode === 'attendance' ? 'attendance' : 'ww');

  useEffect(() => {
    api.get(`/teacher/class/${encodeURIComponent(classInfo.fileName)}/headers`)
      .then(r => {
        setHeaders(r.data);
        const terms = Object.keys(r.data.columns || {});
        if (terms.length > 0) {
          setActiveTermTab(prev => (terms.includes(prev) ? prev : terms[0]));
        }
      })
      .catch(() => toast.error('Failed to load headers.'))
      .finally(() => setLoading(false));
  }, [classInfo.fileName]);

  const handleAddItem = (type) => {
    setHeaders(prev => {
      const next = { ...prev };
      if (type === 'attendance') {
        let idx = next.attendance.findIndex(a => !a.dateStr && (!a.term || isAttTermMatch(a.term, activeTermTab)));
        if (idx === -1) idx = next.attendance.findIndex(a => !a.dateStr);
        if (idx !== -1) {
          next.attendance = [...next.attendance];
          const attTerm = classInfo.templateType === 'tertiary' ? activeTermTab : activeTermTab.replace('Term ', 'T');
          next.attendance[idx] = { ...next.attendance[idx], dateStr: new Date().toLocaleDateString('en-US'), term: attTerm };
        } else {
          toast.error('No more attendance columns available.');
        }
      } else {
        const termData = { ...next.columns[activeTermTab] };
        termData[type] = [...termData[type]];
        const idx = termData[type].findIndex(i => i.hps === null || i.hps === undefined || i.hps === '');
        if (idx !== -1) {
          const activeCount = termData[type].filter(i => i.hps !== null && i.hps !== undefined && i.hps !== '').length;
          const prefix = classInfo.templateType === 'tertiary'
            ? (type === 'ww' ? 'Q' : 'PRC')
            : (type === 'ww' ? 'WW' : 'PT');
          termData[type][idx] = { ...termData[type][idx], hps: 10, label: `${prefix}${activeCount + 1}` };
        } else {
          toast.error(`No more columns available for ${type.toUpperCase()}.`);
        }
        next.columns = { ...next.columns, [activeTermTab]: termData };
      }
      return next;
    });
  };

  const handleUpdate = (type, col, key, val) => {
    setHeaders(prev => {
      const next = { ...prev };
      if (type === 'attendance') {
        const idx = next.attendance.findIndex(a => a.col === col);
        if (idx !== -1) {
          next.attendance = [...next.attendance];
          next.attendance[idx] = { ...next.attendance[idx], [key]: val };
        }
      } else {
        const termData = { ...next.columns[activeTermTab] };
        termData[type] = [...termData[type]];
        const idx = termData[type].findIndex(i => i.col === col);
        if (idx !== -1) {
          termData[type][idx] = { ...termData[type][idx], [key]: val };
        }
        next.columns = { ...next.columns, [activeTermTab]: termData };
      }
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = [];
      const attendanceUpdates = [];
      let skippedLocked = 0;
      for (const [termName, termData] of Object.entries(headers.columns)) {
        if (isTermLocked(termName)) { skippedLocked++; continue; }
        for (const w of termData.ww) updates.push({ termName, col: w.col, hps: w.hps, label: w.label, dateStr: w.date });
        for (const p of termData.pt) updates.push({ termName, col: p.col, hps: p.hps, label: p.label, dateStr: p.date });
        if (termData.exam) {
          for (const e of termData.exam) updates.push({ termName, col: e.col, hps: e.hps, label: e.label, dateStr: e.date });
        }
      }
      for (const a of headers.attendance) {
        const rawT = a.term ? String(a.term).trim() : '';
        const fullTermName = /^T\d+$/i.test(rawT) ? rawT.replace(/^T/i, 'Term ') : (rawT || null);
        if (fullTermName && isTermLocked(fullTermName)) { skippedLocked++; continue; }
        attendanceUpdates.push({ col: a.col, dateStr: a.dateStr, term: a.term });
      }
      if (updates.length === 0 && attendanceUpdates.length === 0 && skippedLocked > 0) {
        toast.error('Selected terms are locked by the administrator.');
        return;
      }
      await api.put(`/teacher/class/${encodeURIComponent(classInfo.fileName)}/headers`, { updates, attendanceUpdates });
      toast.success('Activities/Attendance saved successfully!');
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}><LoadingSpinner /></div>;
  if (!headers) return <div style={{ padding: 48, textAlign: 'center' }}>Failed to load headers.</div>;

  const renderTable = (items, type) => {
    if (!items) return null;
    const activeItems = type === 'exam' ? items : items.filter(item => type === 'attendance' ? item.dateStr : (item.hps !== null && item.hps !== undefined));
    const isLocked = isTermLocked(activeTermTab);

    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h4 style={{ fontWeight: 600 }}>{type === 'ww' ? 'Written Works' : type === 'pt' ? 'Performance Tasks' : type === 'exam' ? 'Term Exams' : 'Attendance Dates'}</h4>
          {type !== 'exam' && (
            <button className="btn btn-primary btn-sm" onClick={() => handleAddItem(type)} disabled={isLocked}>
              + Add {type === 'attendance' ? "Today's Date" : 'Item'}
            </button>
          )}
        </div>
        {activeItems.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', border: '1px dashed var(--border)', borderRadius: 8 }}>
            No items yet. Click "Add Item" to add one.
          </div>
        ) : (
          <div className="table-wrapper" style={{ maxHeight: 400 }}>
            <table className="data-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'white' }}>
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  {type !== 'attendance' && <th>HPS</th>}
                  <th>Label / Term</th>
                  <th>Date</th>
                  {type !== 'exam' && <th className="no-print">Action</th>}
                </tr>
              </thead>
              <tbody>
                {activeItems.map((item, i) => (
                  <tr key={item.col}>
                    <td>{i + 1}</td>
                    {type !== 'attendance' && (
                      <td>
                        <input type="number" min="0" value={item.hps ?? ''} onChange={e => handleUpdate(type, item.col, 'hps', e.target.value === '' ? '' : Number(e.target.value))} style={{ width: 80, padding: 4 }} disabled={isLocked} />
                      </td>
                    )}
                    <td>
                      {type === 'exam' ? (
                        <span style={{
                          fontWeight: 500,
                          color: 'var(--text-secondary)',
                          whiteSpace: 'nowrap'
                        }}>
                          {item.label}
                        </span>
                      ) : (
                        <input type="text" value={type === 'attendance' ? (item.term || '') : (item.label || '')} onChange={e => handleUpdate(type, item.col, type === 'attendance' ? 'term' : 'label', e.target.value)} style={{ width: 100, padding: 4 }} disabled={isLocked} />
                      )}
                    </td>
                    <td>
                      <input type="text" placeholder="e.g. 10/06/2026" value={type === 'attendance' ? (item.dateStr || '') : (item.date || '')} onChange={e => handleUpdate(type, item.col, type === 'attendance' ? 'dateStr' : 'date', e.target.value)} style={{ width: 120, padding: 4 }} disabled={isLocked} />
                    </td>
                    {type !== 'exam' && (
                      <td>
                        <button className="btn btn-ghost btn-sm" disabled={isLocked} onClick={() => {
                          if (type === 'attendance') {
                            handleUpdate(type, item.col, 'dateStr', '');
                            handleUpdate(type, item.col, 'term', '');
                          } else {
                            handleUpdate(type, item.col, 'hps', null);
                            handleUpdate(type, item.col, 'label', '');
                            handleUpdate(type, item.col, 'date', '');
                          }
                        }} style={{ color: 'var(--danger)' }} title="Remove item"><X size={14} /></button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ padding: 20 }}>
      <div className="tabs" style={{ marginBottom: 16 }}>
        {initialMode !== 'attendance' && (
          <>
            <button className={`tab-btn ${activeComponentTab === 'ww' ? 'active' : ''}`} onClick={() => setActiveComponentTab('ww')}>
              {classInfo.templateType === 'tertiary' ? 'Quizzes' : 'Written Works'}
            </button>
            <button className={`tab-btn ${activeComponentTab === 'pt' ? 'active' : ''}`} onClick={() => setActiveComponentTab('pt')}>
              {classInfo.templateType === 'tertiary' ? 'Performance Tasks / Lab' : 'Performance Tasks'}
            </button>
            <button className={`tab-btn ${activeComponentTab === 'exam' ? 'active' : ''}`} onClick={() => setActiveComponentTab('exam')}>
              {classInfo.templateType === 'tertiary' ? 'Major Exam' : 'Exams'}
            </button>
          </>
        )}
        <button className={`tab-btn ${activeComponentTab === 'attendance' ? 'active' : ''}`} onClick={() => setActiveComponentTab('attendance')}>Attendance</button>
      </div>
      <div className="tabs" style={{ marginBottom: 16 }}>
        {Object.keys(headers.columns || {}).map(t => (
          <button key={t} className={`tab-btn ${activeTermTab === t ? 'active' : ''}`} onClick={() => setActiveTermTab(t)}>{t}</button>
        ))}
      </div>
      {activeComponentTab === 'ww' && renderTable(headers.columns?.[activeTermTab]?.ww, 'ww')}
      {activeComponentTab === 'pt' && renderTable(headers.columns?.[activeTermTab]?.pt, 'pt')}
      {activeComponentTab === 'exam' && renderTable(headers.columns?.[activeTermTab]?.exam, 'exam')}
      {activeComponentTab === 'attendance' && renderTable(headers.attendance?.filter(a => isAttTermMatch(a.term, activeTermTab)), 'attendance')}
      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button className="btn btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <LoadingSpinner /> : <Save size={14} />} Save Columns
        </button>
      </div>
    </div>
  );
}


function ClassSettingsModal({ classInfo, settings, onClose, onSaved }) {
  const [form, setForm] = useState(() => {
    return {
      hideTerm1: false,
      hideTerm2: true,
      hideTerm3: true,
      hideTerm4: true,
      ...settings
    };
  });

  const updateSetting = async (key, val, subKey) => {
    let newForm = { ...form };
    if (subKey) {
      newForm[key] = { ...(newForm[key] || {}), [subKey]: val };
    } else {
      newForm[key] = val;
    }
    setForm(newForm);

    // Auto-save
    try {
      await api.put(`/teacher/class/${encodeURIComponent(classInfo.fileName)}/settings`, newForm);
      onSaved();
    } catch {
      toast.error('Failed to auto-save settings');
    }
  };

  const isTertiary = classInfo?.templateType === 'tertiary';
  const terms = isTertiary ? [
    { id: 1, name: 'PRELIMS', hideKey: 'hideTerm1', termKey: 'PRELIMS' },
    { id: 2, name: 'MIDTERM', hideKey: 'hideTerm2', termKey: 'MIDTERM' },
    { id: 3, name: 'PRE-FINALS', hideKey: 'hideTerm3', termKey: 'PRE-FINALS' },
    { id: 4, name: 'FINALS', hideKey: 'hideTerm4', termKey: 'FINALS' }
  ] : [
    { id: 1, name: 'Term 1', hideKey: 'hideTerm1', termKey: 'Term 1' },
    { id: 2, name: 'Term 2', hideKey: 'hideTerm2', termKey: 'Term 2' },
    { id: 3, name: 'Term 3', hideKey: 'hideTerm3', termKey: 'Term 3' }
  ];

  return (
    <div style={{ padding: '24px 32px' }}>
      <h3 style={{ marginBottom: 8, fontSize: '1.25rem', fontWeight: 600 }}>Term & Grade Visibility Options</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: '0.9rem', lineHeight: 1.5 }}>
        Manage what students can see in their grade portal. You can hide an entire term (all scores and grades) or just hide the final calculated grade for that term.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '60vh', overflowY: 'auto', paddingRight: 8 }}>
        {terms.map(t => {
          const isTermHidden = form[t.hideKey] === true;
          const isFinalReleased = form.releaseFinals?.[t.name] !== false && (t.termKey ? form.releaseFinals?.[t.termKey] !== false : true);
          const isBreakdownHidden = form.hideBreakdown?.[t.name] === true || (t.termKey ? form.hideBreakdown?.[t.termKey] === true : false);

          return (
            <div key={t.id} style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              opacity: isTermHidden ? 0.75 : 1,
              transition: 'all 0.2s ease'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '1rem', color: isTermHidden ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                    {t.name}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {isTermHidden ? 'Term is currently hidden from students.' : 'Students can see their quiz/activity scores.'}
                  </div>
                </div>
                <label className="toggle" title={`Toggle ${t.name} Visibility`}>
                  <input
                    type="checkbox"
                    checked={!isTermHidden}
                    onChange={e => updateSetting(t.hideKey, !e.target.checked)}
                  />
                  <span className="toggle-slider" />
                </label>
              </div>

              {!isTermHidden && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 16, borderTop: '1px dashed var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        Show Final Grade to Students
                      </div>
                    </div>
                    <label className="toggle toggle-sm">
                      <input
                        type="checkbox"
                        checked={isFinalReleased}
                        onChange={e => {
                          updateSetting('releaseFinals', e.target.checked, t.name);
                          if (t.termKey && t.termKey !== t.name) updateSetting('releaseFinals', e.target.checked, t.termKey);
                        }}
                      />
                      <span className="toggle-slider" />
                    </label>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        Hide Grade Breakdown
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Only final grade shown ({isTertiary ? 'Quizzes, PT/Lab, Exams hidden' : 'WW, PT, Exams hidden'})
                      </div>
                    </div>
                    <label className="toggle toggle-sm">
                      <input
                        type="checkbox"
                        checked={isBreakdownHidden}
                        onChange={e => {
                          updateSetting('hideBreakdown', e.target.checked, t.name);
                          if (t.termKey && t.termKey !== t.name) updateSetting('hideBreakdown', e.target.checked, t.termKey);
                        }}
                      />
                      <span className="toggle-slider" />
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>



      <div style={{ marginTop: 32, display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ─── Unified Class Configuration Modal ───────────────────────────────────────
function ClassConfigModal({ classInfo, isTermLocked = () => false, settings = {}, initialTab = 'activities', onClose, onSaved, initialMode = 'table' }) {
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{
        display: 'flex',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-input)',
        padding: '0 20px',
        gap: 8,
        alignItems: 'center'
      }}>
        <button
          type="button"
          onClick={() => setActiveTab('activities')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            border: 'none',
            background: 'transparent',
            borderBottom: activeTab === 'activities' ? '2.5px solid var(--brand-600)' : '2.5px solid transparent',
            color: activeTab === 'activities' ? 'var(--brand-600)' : 'var(--text-muted)',
            fontWeight: activeTab === 'activities' ? 700 : 500,
            fontSize: '0.875rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <Sliders size={16} />
          <span>{initialMode === 'attendance' ? 'Manage Attendance Dates' : 'Activities & Attendance'}</span>
        </button>

        {initialMode !== 'attendance' && (
          <button
            type="button"
            onClick={() => setActiveTab('visibility')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 18px',
              border: 'none',
              background: 'transparent',
              borderBottom: activeTab === 'visibility' ? '2.5px solid var(--brand-600)' : '2.5px solid transparent',
              color: activeTab === 'visibility' ? 'var(--brand-600)' : 'var(--text-muted)',
              fontWeight: activeTab === 'visibility' ? 700 : 500,
              fontSize: '0.875rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Eye size={16} />
            <span>Grade & Term Visibility</span>
          </button>
        )}
      </div>

      <div style={{ padding: 0 }}>
        {activeTab === 'activities' ? (
          <ManageColumnsModal
            classInfo={classInfo}
            isTermLocked={isTermLocked}
            onClose={onClose}
            onSaved={onSaved}
            initialMode={initialMode}
          />
        ) : (
          <ClassSettingsModal
            classInfo={classInfo}
            settings={settings}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </div>
    </div>
  );
}

// ─── Grade Edit Mode ──────────────────────────────────────────────────────────

function GradeEditModal({ classInfo, initialMode = 'table' }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState(initialMode); // 'table' | 'individual' | 'attendance'
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [activeTermTab, setActiveTermTab] = useState('Term 1');
  const [activeComponentTab, setActiveComponentTab] = useState('summary'); // 'summary' | 'ww' | 'pt' | 'exam' | 'attendance'
  const [configOpen, setConfigOpen] = useState(false);
  const [configTab, setConfigTab] = useState('activities'); // 'activities' | 'visibility'
  const [classSettings, setClassSettings] = useState({});
  const [termLocks, setTermLocks] = useState({});
  const isTermLocked = (term) => typeof termLocks[term] === 'object' ? termLocks[term]?.[classInfo.fileName] : termLocks[term];
  const [changes, setChanges] = useState({}); // { studentNo: { termName: { key: updObj } } }

  const handleKeyDown = (e, rowIdx, colIdx, maxRow, maxCol) => {
    if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Enter'].includes(e.key)) {
      e.preventDefault();
      let nextRow = rowIdx;
      let nextCol = colIdx;
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        nextRow = Math.min(rowIdx + 1, maxRow);
      } else if (e.key === 'ArrowUp') {
        nextRow = Math.max(rowIdx - 1, 0);
      } else if (e.key === 'ArrowRight') {
        nextCol = Math.min(colIdx + 1, maxCol);
      } else if (e.key === 'ArrowLeft') {
        nextCol = Math.max(colIdx - 1, 0);
      }

      if (nextRow !== rowIdx || nextCol !== colIdx) {
        const nextInput = document.querySelector(`input[data-row="${nextRow}"][data-col="${nextCol}"]`);
        if (nextInput) {
          nextInput.focus();
          nextInput.select();
        }
      }
    }
  };
  const [search, setSearch] = useState('');

  const loadClassData = useCallback(() => {
    return Promise.all([
      api.get(`/teacher/class/${encodeURIComponent(classInfo.fileName)}/full`),
      api.get('/settings/public')
    ]).then(([rClass, rSet]) => {
      const newStudents = rClass.data.students || [];
      setStudents(newStudents);
      setClassSettings(rClass.data.settings || {});
      setTermLocks(rSet.data.termLocks || {});
      setSelectedStudent(prev => {
        if (!prev) return prev;
        return newStudents.find(s => s.studentNo === prev.studentNo) || prev;
      });
    }).catch(() => toast.error('Failed to load class data.'));
  }, [classInfo.fileName]);

  useEffect(() => {
    loadClassData().finally(() => setLoading(false));
  }, [loadClassData]);

  const updateScore = (studentNo, termName, col, row, hps, label, value, sheet, attTerm) => {
    setChanges(prev => {
      const key = `${studentNo}-${termName}-${sheet || ''}-${col}`;
      const newChanges = { ...prev };
      if (!newChanges[studentNo]) newChanges[studentNo] = {};
      if (!newChanges[studentNo][termName]) newChanges[studentNo][termName] = {};
      newChanges[studentNo][termName][key] = { studentNo, termName, col, row, hps, label, value, sheet, ...(attTerm ? { term: attTerm } : {}) };
      return newChanges;
    });
  };

  const getScore = (studentNo, termName, col, originalScore, sheet = '') => {
    const key = `${studentNo}-${termName}-${sheet || ''}-${col}`;
    const change = changes[studentNo]?.[termName]?.[key];
    return change !== undefined ? change.value : originalScore;
  };

  const hasChanges = (studentNo) => !!changes[studentNo] && Object.values(changes[studentNo]).some(t => Object.keys(t).length > 0);

  const saveStudentChanges = async (studentNo) => {
    const studentChanges = changes[studentNo];
    if (!studentChanges) return;
    const updates = [];
    for (const termChanges of Object.values(studentChanges)) {
      for (const upd of Object.values(termChanges)) {
        updates.push(upd);
      }
    }
    if (updates.length === 0) return;
    setSaving(true);
    try {
      await api.put(`/teacher/class/${encodeURIComponent(classInfo.fileName)}/student/${studentNo}`, { updates });
      const newChanges = { ...changes };
      delete newChanges[studentNo];
      setChanges(newChanges);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed.');
      return false;
    }
  };

  const handleSaveSingleStudent = async (studentNo) => {
    setSaving(true);
    const success = await saveStudentChanges(studentNo);
    if (success) {
      await loadClassData();
      toast.success(`Scores saved for student.`);
    }
    setSaving(false);
  };

  const saveAllChanges = async () => {
    const studentNos = Object.keys(changes);
    if (studentNos.length === 0) { toast('No changes to save.'); return; }
    setSaving(true);

    const updatesByStudent = {};
    for (const studentNo of studentNos) {
      const studentChanges = changes[studentNo];
      const updates = [];
      for (const termChanges of Object.values(studentChanges)) {
        for (const upd of Object.values(termChanges)) {
          updates.push(upd);
        }
      }
      if (updates.length > 0) {
        updatesByStudent[studentNo] = updates;
      }
    }

    try {
      await api.put(`/teacher/class/${encodeURIComponent(classInfo.fileName)}/batch-update`, { updatesByStudent });
      setChanges({});
      await loadClassData();
      toast.success('Saved all changes successfully!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed.');
    }

    setSaving(false);
  };

  const filtered = students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.studentNo.includes(search));


  const termNames = students.length > 0
    ? Object.keys(students[0].terms || {})
    : (classInfo.templateType === 'tertiary' ? ['PRELIMS', 'MIDTERM', 'PRE-FINALS', 'FINALS'] : ['Term 1', 'Term 2', 'Term 3']);
  const visibleTerms = termNames;
  const effectiveTermTab = visibleTerms.includes(activeTermTab) ? activeTermTab : (visibleTerms[0] || activeTermTab);

  const wwPctLbl = Math.round((classInfo.weights?.writtenOral ?? 0.2) * 100);
  const ptPctLbl = Math.round((classInfo.weights?.performanceTask ?? 0.3) * 100);
  const exPctLbl = Math.round((classInfo.weights?.termExam ?? 0.5) * 100);

  const renderStudentTermEditor = (student, termName) => {
    const term = student.terms?.[termName];
    if (!term) return <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No data for {termName}.</p>;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {[
          [classInfo.templateType === 'tertiary' ? `Quizzes (${wwPctLbl}%)` : 'Written Works', term.quizzes || term.writtenWorks],
          [classInfo.templateType === 'tertiary' ? `Performance Tasks / Laboratory (${ptPctLbl}%)` : 'Performance Tasks', term.performanceTasks],
          [classInfo.templateType === 'tertiary' ? `Major Examination (${exPctLbl}%)` : 'Examinations', Object.values(term.exams || {})]
        ].map(([title, items]) => (
          items && items.length > 0 ? (
            <div key={title}>
              <h5 style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: 10, color: 'var(--text-secondary)' }}>{title}</h5>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr><th>Item</th>{title !== 'Attendance' && <th>Max Score (HPS)</th>}<th>Score / Status</th></tr>
                  </thead>
                  <tbody>
                    {items.map((item, i) => {
                      const val = getScore(student.studentNo, title === 'Attendance' ? 'Attendance' : termName, item.col, title === 'Attendance' ? item.status : item.score, item.sheet);
                      const changed = val !== (title === 'Attendance' ? item.status : item.score);
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight: 500 }}>{title === 'Attendance' ? item.date : item.label}</td>
                          {title !== 'Attendance' && <td style={{ color: 'var(--text-muted)' }}>{item.hps}</td>}
                          <td>
                            {title === 'Attendance' ? (
                              <input
                                type="text"
                                className={`score-input ${changed ? 'changed' : ''} ${val && !['P', 'A', 'L', 'E'].includes(val.toUpperCase()) ? 'error-cell' : ''}`}
                                style={{ width: '80px', textAlign: 'center', textTransform: 'uppercase' }}
                                maxLength="1"
                                disabled={isTermLocked(termName)}
                                value={val || ''}
                                title="P: Present, A: Absent, L: Late, E: Excused"
                                onChange={e => {
                                  let inputVal = e.target.value.toUpperCase();
                                  updateScore(student.studentNo, 'Attendance', item.col, item.row, null, null, inputVal, item.sheet, item.term);
                                }}
                              />
                            ) : (
                              <input
                                type="number" min="0" max={item.hps} step="0.25"
                                inputMode="decimal"
                                className={`score-input ${changed ? 'changed' : ''} ${val > item.hps ? 'error-cell' : ''}`}
                                disabled={isTermLocked(termName)}
                                value={val ?? ''}
                                onChange={e => updateScore(student.studentNo, termName, item.col, item.row, item.hps, item.label, e.target.value === '' ? null : parseFloat(e.target.value), item.sheet)}
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null
        ))}
      </div>
    );
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Redesigned Edit Mode Toolbar */}
      <div className="edit-toolbar no-print">
        {/* Left: Search & Mode Toggle */}
        <div className="edit-toolbar-left">
          <div className="search-wrapper" style={{ margin: 0, minWidth: 220 }}>
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search student..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)'
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {initialMode !== 'attendance' && (
            <div className="segmented-control">
              <button
                type="button"
                onClick={() => setMode('table')}
                className={`segmented-btn ${mode === 'table' ? 'active' : ''}`}
              >
                Table View
              </button>
              <button
                type="button"
                onClick={() => setMode('individual')}
                className={`segmented-btn ${mode === 'individual' ? 'active' : ''}`}
              >
                Individual
              </button>
            </div>
          )}
        </div>

        {/* Right: Print, Grouped Settings & Save */}
        <div className="edit-toolbar-right">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
            title="Print record"
          >
            <Printer size={14} />
            <span>Print</span>
          </button>

          {/* Grouped Settings Dropdown */}
          <DropdownMenu
            trigger={
              <button type="button" className="btn btn-secondary btn-sm">
                <Settings size={14} />
                <span>Class Options</span>
                <ChevronDown size={13} />
              </button>
            }
            align="right"
          >
            <DropdownHeader>Configuration</DropdownHeader>
            <DropdownItem
              icon={<Sliders size={15} />}
              title={initialMode === 'attendance' ? 'Manage Attendance Dates' : 'Manage Activities & Attendance'}
              subtitle="Configure HPS, dates, exams & columns"
              onClick={() => { setConfigTab('activities'); setConfigOpen(true); }}
            />
            {initialMode !== 'attendance' && (
              <DropdownItem
                icon={<Eye size={15} />}
                title="Class Settings & Visibility"
                subtitle="Release final grades & toggle student views"
                onClick={() => { setConfigTab('visibility'); setConfigOpen(true); }}
              />
            )}
          </DropdownMenu>

          {/* Save Button with Unsaved Changes Badge */}
          {Object.keys(changes).length > 0 && (
            <button
              type="button"
              className="btn btn-primary btn-sm save-changes-btn"
              onClick={saveAllChanges}
              disabled={saving}
            >
              {saving ? <LoadingSpinner size="sm" /> : <Save size={14} />}
              <span>Save All</span>
              <span className="save-badge">{Object.keys(changes).length}</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Class Settings Modal */}
      <Modal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title={`Class Settings — ${classInfo.subject || classInfo.fileName?.replace('.xlsx', '')}`}
        size="lg"
      >
        <ClassConfigModal
          classInfo={classInfo}
          isTermLocked={isTermLocked}
          settings={classSettings}
          initialTab={configTab}
          onClose={() => setConfigOpen(false)}
          onSaved={() => {
            setLoading(true);
            loadClassData().finally(() => setLoading(false));
          }}
          initialMode={initialMode}
        />
      </Modal>

      {loading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><LoadingSpinner size="lg" /></div> : (
        <div style={{ flex: 1, overflow: 'auto' }}>
          {mode === 'individual' ? (
            !selectedStudent ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {filtered.map((s, i) => (
                  <div key={i} className="card" style={{ padding: 14, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={() => setSelectedStudent(s)}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--grad-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8125rem', color: 'var(--violet-700)' }}>
                        {s.name.split(' ').map(p => p[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <p style={{ fontWeight: 600 }}>{s.name}</p>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{s.studentNo}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {hasChanges(s.studentNo) && <span className="badge badge-warning">Unsaved</span>}
                      <span style={{ color: 'var(--violet-400)' }}>›</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setSelectedStudent(null)}>← Back</button>
                  <h4 style={{ fontWeight: 700 }}>{selectedStudent.name}</h4>
                  {hasChanges(selectedStudent.studentNo) && (
                    <button className="btn btn-primary btn-sm" onClick={() => handleSaveSingleStudent(selectedStudent.studentNo)} disabled={saving}>
                      <Save size={14} /> Save Changes
                    </button>
                  )}
                </div>
                <div className="tabs" style={{ marginBottom: 16 }}>
                  {visibleTerms.map(t => <button key={t} className={`tab-btn ${effectiveTermTab === t ? 'active' : ''}`} onClick={() => setActiveTermTab(t)}>{t}</button>)}
                </div>
                {renderStudentTermEditor(selectedStudent, effectiveTermTab)}
              </div>
            )
          ) : mode === 'attendance' ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div className="tabs">
                  {visibleTerms.map(t => <button key={t} className={`tab-btn ${effectiveTermTab === t ? 'active' : ''}`} onClick={() => setActiveTermTab(t)}>{t}</button>)}
                </div>
              </div>
              <div className="table-wrapper" style={{ maxHeight: 'calc(100vh - 250px)' }}>
                <table className="data-table">
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'white' }}>
                    <tr>
                      <th style={{ position: 'sticky', left: 0, zIndex: 11, background: 'var(--brand-50)', minWidth: 40, width: 40, padding: '8px 2px', textAlign: 'center' }}>#</th>
                      <th style={{ position: 'sticky', left: 40, zIndex: 11, background: 'var(--brand-50)', minWidth: 220, width: 220, maxWidth: 220, padding: '8px 8px', overflow: 'hidden', textOverflow: 'ellipsis' }}>Student Name</th>
                      {(() => {
                        const attRecs = (students.find(s => s.attendance?.records?.length > 0))?.attendance?.records || [];
                        const itemsArr = attRecs.filter(a => isAttTermMatch(a.term, effectiveTermTab));
                        return itemsArr.map((item, i) => (
                          <th key={i} style={{ textAlign: 'center', minWidth: 60 }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{!isNaN(new Date(item.date)) ? `${(new Date(item.date).getMonth() + 1).toString().padStart(2, '0')}/${new Date(item.date).getDate().toString().padStart(2, '0')}` : item.date}</div>
                            <div style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 4 }}>
                              {item.dayName || (!isNaN(new Date(item.date)) ? ['Su', 'M', 'T', 'W', 'Th', 'F', 'Sa'][new Date(item.date).getDay()] : '-')}
                            </div>
                          </th>
                        ));
                      })()}
                      <th style={{ position: 'sticky', right: 150, zIndex: 11, textAlign: 'center', minWidth: 50, width: 50, background: 'var(--brand-50)', borderLeft: '2px solid var(--border)', boxShadow: '-2px 0 5px rgba(0,0,0,0.05)' }} title="Total Present">P</th>
                      <th style={{ position: 'sticky', right: 100, zIndex: 11, textAlign: 'center', minWidth: 50, width: 50, background: 'var(--brand-50)' }} title="Total Absent">A</th>
                      <th style={{ position: 'sticky', right: 50, zIndex: 11, textAlign: 'center', minWidth: 50, width: 50, background: 'var(--brand-50)' }} title="Total Late">L</th>
                      <th style={{ position: 'sticky', right: 0, zIndex: 11, textAlign: 'center', minWidth: 50, width: 50, background: 'var(--brand-50)' }} title="Total Excused">E</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, i) => {
                      const attRecs = s.attendance?.records || [];
                      const items = attRecs.filter(a => isAttTermMatch(a.term, effectiveTermTab));

                      return (
                        <tr key={i}>
                          <td style={{ position: 'sticky', left: 0, zIndex: 5, background: 'white', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 2px', minWidth: 40, width: 40 }}>{i + 1}</td>
                          <td style={{ position: 'sticky', left: 40, zIndex: 5, background: 'white', fontWeight: 600, padding: '8px 8px', whiteSpace: 'nowrap', minWidth: 220, width: 220, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</td>
                          {items.map((item, colIdx) => {
                            const val = getScore(s.studentNo, 'Attendance', item.col, item.status, item.sheet);
                            const changed = val !== item.status;
                            return (
                              <td key={colIdx} style={{ textAlign: 'center', padding: '4px', borderLeft: '1px solid var(--border)' }}>
                                <input
                                  type="text"
                                  data-row={i}
                                  data-col={colIdx}
                                  className={`score-input ${changed ? 'changed' : ''} ${val && !['P', 'A', 'L', 'E'].includes(val.toUpperCase()) ? 'error-cell' : ''}`}
                                  style={{
                                    width: '36px', height: '36px', margin: '0 auto', textAlign: 'center', textTransform: 'uppercase',
                                    fontWeight: val ? 700 : 400,
                                    borderRadius: '8px',
                                    border: '1px solid var(--border)',
                                    background: val === 'P' ? '#d1fae5' : val === 'A' ? '#fee2e2' : val === 'L' ? '#fef3c7' : val === 'E' ? '#dbeafe' : 'var(--bg-input)',
                                    color: val === 'P' ? '#065f46' : val === 'A' ? '#991b1b' : val === 'L' ? '#92400e' : val === 'E' ? '#1e40af' : 'inherit'
                                  }}
                                  maxLength="1"
                                  disabled={isTermLocked(effectiveTermTab)}
                                  value={val || ''}
                                  title="P: Present, A: Absent, L: Late, E: Excused"
                                  onKeyDown={(e) => handleKeyDown(e, i, colIdx, filtered.length - 1, items.length - 1)}
                                  onChange={e => {
                                    let inputVal = e.target.value.toUpperCase();
                                    updateScore(s.studentNo, 'Attendance', item.col, item.row, null, null, inputVal, item.sheet, item.term);
                                  }}
                                />
                              </td>
                            );
                          })}
                          {(() => {
                            let p = 0, a = 0, l = 0, e = 0;
                            items.forEach(item => {
                              const val = getScore(s.studentNo, 'Attendance', item.col, item.status, item.sheet)?.toUpperCase();
                              if (val === 'P') p++;
                              if (val === 'A') a++;
                              if (val === 'L') l++;
                              if (val === 'E') e++;
                            });
                            return (
                              <>
                                <td style={{ position: 'sticky', right: 150, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, borderLeft: '2px solid var(--border)', boxShadow: '-2px 0 5px rgba(0,0,0,0.05)' }}>{p > 0 ? p : '-'}</td>
                                <td style={{ position: 'sticky', right: 100, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, color: 'var(--danger)' }}>{a > 0 ? a : '-'}</td>
                                <td style={{ position: 'sticky', right: 50, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, color: 'var(--warning)' }}>{l > 0 ? l : '-'}</td>
                                <td style={{ position: 'sticky', right: 0, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, color: 'var(--info)' }}>{e > 0 ? e : '-'}</td>
                              </>
                            );
                          })()}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            // Table mode: bulk editing and summary
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div className="tabs">
                  {visibleTerms.map(t => <button key={t} className={`tab-btn ${effectiveTermTab === t ? 'active' : ''}`} onClick={() => setActiveTermTab(t)}>{t}</button>)}
                </div>
                <div className="tabs" style={{ gap: 4 }}>
                  <button className={`tab-btn ${activeComponentTab === 'summary' ? 'active' : ''}`} style={{ fontSize: '0.8125rem', padding: '4px 12px' }} onClick={() => setActiveComponentTab('summary')}>Summary</button>
                  <button className={`tab-btn ${activeComponentTab === 'ww' ? 'active' : ''}`} style={{ fontSize: '0.8125rem', padding: '4px 12px' }} onClick={() => setActiveComponentTab('ww')}>
                    {classInfo.templateType === 'tertiary' ? 'Quizzes' : 'Written Works'}
                  </button>
                  <button className={`tab-btn ${activeComponentTab === 'pt' ? 'active' : ''}`} style={{ fontSize: '0.8125rem', padding: '4px 12px' }} onClick={() => setActiveComponentTab('pt')}>
                    {classInfo.templateType === 'tertiary' ? 'Performance Tasks / Lab' : 'Performance Tasks'}
                  </button>
                  <button className={`tab-btn ${activeComponentTab === 'exam' ? 'active' : ''}`} style={{ fontSize: '0.8125rem', padding: '4px 12px' }} onClick={() => setActiveComponentTab('exam')}>
                    {classInfo.templateType === 'tertiary' ? 'Major Exam' : 'Exams'}
                  </button>
                </div>
              </div>

              <div className="table-wrapper" style={{ maxHeight: 'calc(100vh - 250px)' }}>
                <table className="data-table">
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'white' }}>
                    <tr>
                      <th style={{ position: 'sticky', left: 0, zIndex: 11, background: 'var(--brand-50)' }}>#</th>
                      <th style={{ position: 'sticky', left: 40, zIndex: 11, background: 'var(--brand-50)', minWidth: 150 }}>Student Name</th>
                      {activeComponentTab === 'summary' ? (
                        <>
                          <th>Student No.</th>
                          <th>{classInfo.templateType === 'tertiary' ? `Quizzes (${wwPctLbl}%)` : 'WW Score'}</th>
                          <th>{classInfo.templateType === 'tertiary' ? `PT / Lab (${ptPctLbl}%)` : 'PT Score'}</th>
                          <th>{classInfo.templateType === 'tertiary' ? `Major Exam (${exPctLbl}%)` : 'Exam Score'}</th>
                          <th>Initial</th><th>Final Grade</th><th>Status</th><th className="no-print">Action</th>
                        </>
                      ) : (
                        // Component-specific headers
                        (() => {
                          let itemsArr = [];
                          const compKey = activeComponentTab === 'ww'
                            ? (classInfo.templateType === 'tertiary' ? 'quizzes' : 'writtenWorks')
                            : activeComponentTab === 'pt' ? 'performanceTasks' : 'exams';
                          const itemsObj = students[0]?.terms?.[effectiveTermTab]?.[compKey] || students[0]?.terms?.[effectiveTermTab]?.[activeComponentTab === 'ww' ? 'writtenWorks' : 'exams'];
                          itemsArr = Array.isArray(itemsObj) ? itemsObj : Object.values(itemsObj || {});

                          return itemsArr.map((item, i) => (
                            <th key={i} style={{ textAlign: 'center', minWidth: 60 }}>
                              <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.label}</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>HPS: {item.hps}</div>
                            </th>
                          ));
                        })()
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, i) => {
                      const term = s.terms?.[effectiveTermTab];
                      const summ = term?.summary;
                      const compKey = activeComponentTab === 'ww'
                        ? (classInfo.templateType === 'tertiary' ? 'quizzes' : 'writtenWorks')
                        : activeComponentTab === 'pt' ? 'performanceTasks' : 'exams';
                      const rawItems = term?.[compKey] || term?.[activeComponentTab === 'ww' ? 'writtenWorks' : 'exams'];
                      const items = Array.isArray(rawItems) ? rawItems : Object.values(rawItems || {});

                      return (
                        <tr key={i}>
                          <td style={{ position: 'sticky', left: 0, zIndex: 5, background: 'white', color: 'var(--text-muted)' }}>{i + 1}</td>
                          <td style={{ position: 'sticky', left: 40, zIndex: 5, background: 'white', fontWeight: 600 }}>{s.name}</td>

                          {activeComponentTab === 'summary' ? (
                            <>
                              <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem' }}>{s.studentNo}</td>
                              <td>{summ?.wwWS !== null && summ?.wwWS !== undefined ? summ.wwWS.toFixed(2) : '—'}</td>
                              <td>{summ?.ptWS !== null && summ?.ptWS !== undefined ? summ.ptWS.toFixed(2) : '—'}</td>
                              <td>{summ?.examWS !== null && summ?.examWS !== undefined ? summ.examWS.toFixed(2) : '—'}</td>
                              <td>{summ?.initialGrade ?? '—'}</td>
                              <td><GradePill grade={summ?.transmutedGrade} /></td>
                              <td><StatusBadge status={summ?.status} /></td>
                              <td className="no-print">
                                <button className="btn btn-ghost btn-sm" onClick={() => { setSelectedStudent(s); setMode('individual'); }}>
                                  <Edit3 size={13} /> Edit
                                </button>
                              </td>
                            </>
                          ) : (
                            // Component-specific editable cells
                            items.map((item, colIdx) => {
                              const val = getScore(s.studentNo, effectiveTermTab, item.col, item.score, item.sheet);
                              const changed = val !== item.score;
                              return (
                                <td key={colIdx} style={{ textAlign: 'center' }}>
                                  <input
                                    type="number" min="0" max={item.hps} step="0.25"
                                    inputMode="decimal"
                                    data-row={i}
                                    data-col={colIdx}
                                    className={`score-input ${changed ? 'changed' : ''} ${val > item.hps ? 'error-cell' : ''}`}
                                    style={{ width: '80px', margin: '0 auto', textAlign: 'center' }}
                                    disabled={isTermLocked(effectiveTermTab)}
                                    value={val ?? ''}
                                    onKeyDown={(e) => handleKeyDown(e, i, colIdx, filtered.length - 1, items.length - 1)}
                                    onChange={e => updateScore(s.studentNo, effectiveTermTab, item.col, item.row, item.hps, item.label, e.target.value === '' ? null : parseFloat(e.target.value), item.sheet)}
                                  />
                                </td>
                              );
                            })
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Class Detail Page ────────────────────────────────────────────────────────
function ClassDetailPage({ classInfo, onBack }) {
  const [classData, setClassData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('visibility');
  const [activeView, setActiveView] = useState('Grades');
  const [search, setSearch] = useState('');
  const [activeAttTerm, setActiveAttTerm] = useState(classInfo.templateType === 'tertiary' ? 'PRELIMS' : 'Term 1');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [termLocks, setTermLocks] = useState({});
  const reuploadRef = useRef(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncMode, setSyncMode] = useState('push'); // 'push' | 'pull'
  const [syncAuthorized, setSyncAuthorized] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(null);
  const [cloudChecking, setCloudChecking] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [currentDeletionReq, setCurrentDeletionReq] = useState(classInfo.deletionRequest || null);
  const [cancellingRequest, setCancellingRequest] = useState(false);

  const handleCancelRequestInDetail = async () => {
    setCancellingRequest(true);
    try {
      await api.post(`/teacher/classes/${encodeURIComponent(classInfo.fileName)}/cancel-delete-request`);
      toast.success('Deletion request cancelled successfully.');
      setCurrentDeletionReq(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel deletion request.');
    } finally {
      setCancellingRequest(false);
    }
  };

  const checkCloudStatus = async () => {
    setCloudChecking(true);
    const t0 = performance.now();
    try {
      const res = await api.get('/sync/status');
      const latency = Math.round(performance.now() - t0);
      setCloudStatus({ ...res.data, latency });
    } catch {
      const latency = Math.round(performance.now() - t0);
      setCloudStatus({ online: false, latency, error: 'Could not reach server' });
    } finally {
      setCloudChecking(false);
    }
  };

  const openSyncModal = (mode = 'push') => {
    setSyncMode(mode);
    setSyncAuthorized(false);
    setSyncModalOpen(true);
    checkCloudStatus();
  };

  const handleSyncClass = async () => {
    if (!syncAuthorized) return;
    setSyncing(true);
    try {
      if (syncMode === 'pull') {
        const res = await api.post('/sync/pull-from-cloud', { filename: classInfo.fileName });
        toast.success(res.data.message || 'Class successfully pulled from AWS Cloud!');
        setSyncModalOpen(false);
        // Refresh active class data to reflect pulled updates
        const refreshed = await api.get(`/teacher/class/${encodeURIComponent(classInfo.fileName)}`);
        setClassData(refreshed.data);
      } else {
        const res = await api.post('/sync/push-to-cloud', { filename: classInfo.fileName });
        toast.success(res.data.message || 'Class successfully pushed to AWS Cloud!');
        setSyncModalOpen(false);
      }
      window.dispatchEvent(new CustomEvent('grades-synced'));
    } catch (err) {
      toast.error(err.response?.data?.error || `Failed to ${syncMode === 'pull' ? 'pull' : 'push'} class.`);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    api.get(`/teacher/class/${encodeURIComponent(classInfo.fileName)}`)
      .then(r => setClassData(r.data))
      .catch(() => toast.error('Failed to load class.'))
      .finally(() => setLoading(false));
    api.get('/settings/public')
      .then(r => setTermLocks(r.data.termLocks || {}))
      .catch(() => { });
  }, [classInfo.fileName]);

  const isTermLocked = (term) => typeof termLocks[term] === 'object' ? termLocks[term]?.[classInfo.fileName] : termLocks[term];

  const handleReupload = async (file) => {
    setUploadLoading(true);
    try {
      const fd = new FormData();
      fd.append('targetFileName', classInfo.fileName);
      fd.append('gradesFile', file);
      await api.post('/teacher/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('File re-uploaded successfully!');
      const res = await api.get(`/teacher/class/${encodeURIComponent(classInfo.fileName)}`);
      setClassData(res.data);
      window.dispatchEvent(new CustomEvent('grades-synced'));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Re-upload failed.');
    } finally { setUploadLoading(false); }
  };

  const handleDownload = async () => {
    try {
      const res = await api.get(`/teacher/download/${encodeURIComponent(classInfo.fileName)}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', classInfo.fileName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch {
      toast.error('Download failed.');
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><LoadingSpinner size="lg" /></div>;
  const students = classData?.students || [];
  const filtered = students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.studentNo.includes(search));
  const termNames = students.length > 0
    ? Object.keys(students[0].terms || {})
    : (classInfo.templateType === 'tertiary' ? ['PRELIMS', 'MIDTERM', 'PRE-FINALS', 'FINALS'] : ['Term 1', 'Term 2', 'Term 3']);
  const visibleTerms = termNames;
  const effectiveAttTerm = visibleTerms.includes(activeAttTerm) ? activeAttTerm : visibleTerms[0];

  const handleCloseEditMode = () => {
    setEditMode(false);
    api.get(`/teacher/class/${encodeURIComponent(classInfo.fileName)}`)
      .then(r => setClassData(r.data))
      .catch(() => { });
  };

  return (
    <div className="page-content fade-in">
      {/* Pending Deletion Warning Banner */}
      {currentDeletionReq?.status === 'pending' && (
        <div style={{
          borderRadius: 14,
          padding: '14px 20px',
          marginBottom: 20,
          background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
          border: '1px solid #fde68a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b45309', flexShrink: 0 }}>
              <Clock size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.925rem', color: '#92400e', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Class Deletion Request Pending Administrator Approval</span>
                <span className="deletion-pulse-dot" />
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#b45309', marginTop: 2 }}>
                Reason: "{currentDeletionReq.reason}" • Submitted on {new Date(currentDeletionReq.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ borderColor: '#d97706', color: '#92400e', background: 'white', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={handleCancelRequestInDetail}
            disabled={cancellingRequest}
          >
            {cancellingRequest ? <LoadingSpinner size="sm" /> : <RotateCcw size={13} />}
            <span>Cancel Deletion Request</span>
          </button>
        </div>
      )}

      {/* Redesigned Class Header Bar */}
      <div className="class-header-bar no-print">
        <div className="class-header-info">
          <button className="btn btn-ghost btn-sm back-pill-btn" onClick={onBack}>
            ← Back
          </button>
          <div className="class-title-group">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 className="class-title">{classInfo.subject || classInfo.fileName?.replace('.xlsx', '')}</h2>
              <span className="badge badge-brand">{classInfo.section}</span>
            </div>
            <p className="class-subtitle">
              {students.length} Students Enrolled • {classInfo.fileName}
            </p>
          </div>
        </div>

        {/* Grouped Header Actions */}
        <div className="class-header-actions">
          {/* Primary CTA */}
          <button className="btn btn-primary btn-sm btn-hero-cta" onClick={() => setEditMode(true)}>
            <Edit3 size={15} />
            <span>{activeView === "Attendance" ? "Edit Attendance" : "Edit Grades"}</span>
          </button>

          {/* Quick Settings Action */}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => { setSettingsTab('visibility'); setSettingsOpen(true); }}
            title="Class Settings & Activities"
          >
            <Settings size={14} />
            <span>Settings</span>
          </button>

          {/* Cloud Sync Actions */}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openSyncModal('pull')}
            title="Download latest online edits into this offline class spreadsheet"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <CloudDownload size={14} style={{ color: 'var(--brand-600)' }} />
            <span>Pull from AWS</span>
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openSyncModal('push')}
            title="Push and synchronize this offline class to AWS Cloud"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <CloudUpload size={14} />
            <span>Push to AWS</span>
          </button>

          {/* Export & Actions Dropdown */}
          <DropdownMenu
            trigger={
              <button type="button" className="btn btn-secondary btn-sm">
                <Download size={14} />
                <span>Export & Tools</span>
                <ChevronDown size={13} />
              </button>
            }
            align="right"
          >
            <DropdownHeader>Output & Reports</DropdownHeader>
            <DropdownItem
              icon={<Printer size={15} />}
              title="Print Class Record"
              subtitle="Open browser print preview dialog"
              onClick={() => window.print()}
            />
            <DropdownItem
              icon={<FileSpreadsheet size={15} />}
              title="Export Excel Template"
              subtitle="Download .xlsx template with formulas"
              onClick={handleDownload}
            />
            <DropdownDivider />
            <DropdownHeader>Spreadsheet Sync</DropdownHeader>
            <DropdownItem
              icon={uploadLoading ? <LoadingSpinner size="sm" /> : <Upload size={15} />}
              title={uploadLoading ? 'Uploading...' : 'Re-upload Grades'}
              subtitle="Upload updated .xlsx spreadsheet"
              disabled={uploadLoading}
              onClick={() => reuploadRef.current?.click()}
            />
            <DropdownDivider />
            <DropdownHeader>Cloud Integration</DropdownHeader>
            <DropdownItem
              icon={<CloudDownload size={15} />}
              title="Pull Class from AWS"
              subtitle="Fetch latest edits from online portal"
              onClick={() => openSyncModal('pull')}
            />
            <DropdownItem
              icon={<CloudUpload size={15} />}
              title="Push Class to AWS"
              subtitle="Publish offline sheet to online portal"
              onClick={() => openSyncModal('push')}
            />
            <DropdownDivider />
            <DropdownHeader>Danger Zone</DropdownHeader>
            {currentDeletionReq?.status === 'pending' ? (
              <DropdownItem
                icon={<RotateCcw size={15} />}
                title="Cancel Deletion Request"
                subtitle="Withdraw pending request for this class"
                onClick={handleCancelRequestInDetail}
              />
            ) : (
              <DropdownItem
                icon={<Trash2 size={15} />}
                danger
                title="Delete Subject / Class"
                subtitle="Submit deletion request for Admin approval"
                onClick={() => setDeleteModalOpen(true)}
              />
            )}
          </DropdownMenu>
          <input
            ref={reuploadRef}
            type="file"
            accept=".xlsx"
            style={{ display: 'none' }}
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) handleReupload(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Student {activeView}</h3>
            <span className="badge badge-neutral" style={{ fontSize: '0.75rem', fontWeight: 600 }}>{students.length} students</span>
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${activeView === 'Grades' ? 'active' : ''}`}
                onClick={() => setActiveView('Grades')}
              >
                Grades
              </button>
              <button
                type="button"
                className={`segmented-btn ${activeView === 'Attendance' ? 'active' : ''}`}
                onClick={() => setActiveView('Attendance')}
              >
                Attendance
              </button>
            </div>

            <div className="search-wrapper" style={{ margin: 0, minWidth: 200 }}>
              <Search size={14} className="search-icon" />
              <input type="text" className="search-input" placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {activeView === 'Grades' && (
          <div className="table-wrapper" style={{ borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th><th>Student Name</th><th>Student No.</th>
                  {classInfo.templateType === 'tertiary' ? (
                    <>
                      <th>Prelims</th><th>Midterm</th><th>Pre-Finals</th><th>Finals</th>
                    </>
                  ) : (
                    <>
                      <th>Term 1</th><th>Term 2</th><th>Term 3</th>
                    </>
                  )}
                  <th>Final</th><th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => {
                  const gs = s.gradingSummary;
                  return (
                    <tr key={i}>
                      <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td style={{ fontWeight: 600 }}>{s.name}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem' }}>{s.studentNo}</td>
                      {classInfo.templateType === 'tertiary' ? (
                        <>
                          <td><GradePill grade={gs?.term1 || s.terms?.['PRELIMS']?.transmutedGrade} /></td>
                          <td><GradePill grade={gs?.term2 || s.terms?.['MIDTERM']?.transmutedGrade} /></td>
                          <td><GradePill grade={gs?.term3 || s.terms?.['PRE-FINALS']?.transmutedGrade} /></td>
                          <td><GradePill grade={gs?.term4 || s.terms?.['FINALS']?.transmutedGrade} /></td>
                        </>
                      ) : (
                        <>
                          <td><GradePill grade={gs?.term1 || s.terms?.['Term 1']?.transmutedGrade} /></td>
                          <td><GradePill grade={gs?.term2 || s.terms?.['Term 2']?.transmutedGrade} /></td>
                          <td><GradePill grade={gs?.term3 || s.terms?.['Term 3']?.transmutedGrade} /></td>
                        </>
                      )}
                      <td><GradePill grade={gs?.finalGrade} /></td>
                      <td>{gs?.remarks ? <StatusBadge status={gs.remarks} /> : <span className="badge badge-neutral">Pending</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeView === 'Attendance' && (
          <>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: 10, alignItems: 'center', background: '#f8fafc' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Select Term:</span>
              <div className="tabs" style={{ gap: 4 }}>
                {visibleTerms.map(t => (
                  <button
                    key={t}
                    className={`tab-btn ${effectiveAttTerm === t ? 'active' : ''}`}
                    style={{ fontSize: '0.8125rem', padding: '4px 12px' }}
                    onClick={() => setActiveAttTerm(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="table-wrapper" style={{ borderRadius: 0, maxHeight: '500px', overflowX: 'auto', maxWidth: '100%', width: '100%', minWidth: 0 }}>
              <table className="data-table">
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'white' }}>
                  <tr>
                    <th style={{ position: 'sticky', left: 0, zIndex: 11, background: 'var(--brand-50)', minWidth: 40, width: 40, padding: '8px 2px', textAlign: 'center' }}>#</th>
                    <th style={{ position: 'sticky', left: 40, zIndex: 11, background: 'var(--brand-50)', minWidth: 220, width: 220, maxWidth: 220, padding: '8px 8px', overflow: 'hidden', textOverflow: 'ellipsis' }}>Student Name</th>
                    {(() => {
                      const attRecs = (filtered.find(s => s.attendance?.records?.length > 0))?.attendance?.records || [];
                      const itemsArr = attRecs.filter(a => isAttTermMatch(a.term, effectiveAttTerm));
                      return itemsArr.map((item, i) => (
                        <th key={i} style={{ textAlign: 'center', minWidth: 50, padding: '8px 4px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.75rem' }}>{!isNaN(new Date(item.date)) ? `${(new Date(item.date).getMonth() + 1).toString().padStart(2, '0')}/${new Date(item.date).getDate().toString().padStart(2, '0')}` : item.date}</div>
                          <div style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.65rem', marginTop: 4 }}>
                            {item.dayName || (!isNaN(new Date(item.date)) ? ['Su', 'M', 'T', 'W', 'Th', 'F', 'Sa'][new Date(item.date).getDay()] : '-')}
                          </div>
                        </th>
                      ));
                    })()}
                    <th style={{ position: 'sticky', right: 120, zIndex: 11, textAlign: 'center', minWidth: 40, width: 40, background: 'var(--brand-50)', borderLeft: '2px solid var(--border)', boxShadow: '-2px 0 5px rgba(0,0,0,0.05)' }} title="Total Present">P</th>
                    <th style={{ position: 'sticky', right: 80, zIndex: 11, textAlign: 'center', minWidth: 40, width: 40, background: 'var(--brand-50)' }} title="Total Absent">A</th>
                    <th style={{ position: 'sticky', right: 40, zIndex: 11, textAlign: 'center', minWidth: 40, width: 40, background: 'var(--brand-50)' }} title="Total Late">L</th>
                    <th style={{ position: 'sticky', right: 0, zIndex: 11, textAlign: 'center', minWidth: 40, width: 40, background: 'var(--brand-50)' }} title="Total Excused">E</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s, i) => {
                    const attRecs = s.attendance?.records || [];
                    const items = attRecs.filter(a => isAttTermMatch(a.term, effectiveAttTerm));

                    return (
                      <tr key={i}>
                        <td style={{ position: 'sticky', left: 0, zIndex: 5, background: 'white', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 2px', minWidth: 40, width: 40 }}>{i + 1}</td>
                        <td style={{ position: 'sticky', left: 40, zIndex: 5, background: 'white', fontWeight: 600, padding: '8px 8px', whiteSpace: 'nowrap', minWidth: 220, width: 220, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</td>
                        {items.map((item, colIdx) => {
                          let bg = 'transparent';
                          let color = 'var(--text-muted)';
                          if (item.status === 'P') { bg = '#d1fae5'; color = '#065f46'; }
                          else if (item.status === 'A') { bg = '#fee2e2'; color = '#991b1b'; }
                          else if (item.status === 'L') { bg = '#fef3c7'; color = '#92400e'; }
                          else if (item.status === 'E') { bg = '#dbeafe'; color = '#1e40af'; }

                          return (
                            <td key={colIdx} style={{ textAlign: 'center', padding: '4px 8px', borderLeft: '1px dashed var(--border)' }}>
                              <div style={{
                                width: 24, height: 24, margin: '0 auto',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                borderRadius: 6, background: bg, color: color,
                                fontWeight: item.status ? 700 : 400, fontSize: '0.75rem'
                              }}>
                                {item.status || '—'}
                              </div>
                            </td>
                          );
                        })}
                        {(() => {
                          let p = 0, a = 0, l = 0, e = 0;
                          items.forEach(item => {
                            const val = item.status?.toUpperCase();
                            if (val === 'P') p++;
                            if (val === 'A') a++;
                            if (val === 'L') l++;
                            if (val === 'E') e++;
                          });
                          return (
                            <>
                              <td style={{ position: 'sticky', right: 120, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, borderLeft: '2px solid var(--border)', boxShadow: '-2px 0 5px rgba(0,0,0,0.05)' }}>{p > 0 ? p : '-'}</td>
                              <td style={{ position: 'sticky', right: 80, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, color: 'var(--danger)' }}>{a > 0 ? a : '-'}</td>
                              <td style={{ position: 'sticky', right: 40, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, color: 'var(--warning)' }}>{l > 0 ? l : '-'}</td>
                              <td style={{ position: 'sticky', right: 0, zIndex: 5, background: 'white', textAlign: 'center', fontWeight: 600, color: 'var(--info)' }}>{e > 0 ? e : '-'}</td>
                            </>
                          );
                        })()}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Edit Modal */}
      <Modal open={editMode} onClose={handleCloseEditMode} title={`Edit ${activeView === "Attendance" ? "Attendance" : "Grades"} — ${classInfo.subject || classInfo.fileName}`} size="xl">
        <GradeEditModal classInfo={classInfo} onClose={handleCloseEditMode} initialMode={activeView === "Attendance" ? "attendance" : "table"} />
      </Modal>

      {/* Class Settings Modal from Detail View */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title={`Class Settings — ${classInfo.subject || classInfo.fileName?.replace('.xlsx', '')}`}
        size="lg"
      >
        <ClassConfigModal
          classInfo={classInfo}
          isTermLocked={isTermLocked}
          settings={classData?.settings || {}}
          initialTab={settingsTab}
          onClose={() => setSettingsOpen(false)}
          onSaved={() => {
            api.get(`/teacher/class/${encodeURIComponent(classInfo.fileName)}`)
              .then(r => setClassData(r.data))
              .catch(() => { });
          }}
          initialMode={activeView === 'Attendance' ? 'attendance' : 'table'}
        />
      </Modal>

      {/* Cloud Sync Modal for this specific class */}
      {syncModalOpen && (
        <Modal
          open={syncModalOpen}
          onClose={() => { if (!syncing) setSyncModalOpen(false); }}
          title={syncMode === 'pull' ? 'Authorize Pull from AWS Cloud (Online ➔ Offline)' : 'Authorize Push to AWS Cloud (Offline ➔ Online)'}
          size="md"
        >
          <div style={{ padding: '4px 0' }}>
            {/* Directional Flow Box */}
            <div className={`cloud-transfer-box ${syncMode}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: syncMode === 'push' ? 'var(--grad-main)' : 'rgba(245, 158, 11, 0.2)',
                  color: syncMode === 'push' ? 'white' : '#d97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {syncMode === 'push' ? <Laptop size={20} /> : <Server size={20} />}
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Source</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {syncMode === 'push' ? (classInfo.subject || classInfo.fileName) : 'Live AWS EC2 Cloud'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                <ArrowRight size={18} color={syncMode === 'push' ? 'var(--brand-600)' : '#d97706'} />
                <span style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {syncMode === 'push' ? 'Push' : 'Pull'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: syncMode === 'push' ? 'rgba(16, 185, 129, 0.2)' : 'var(--grad-main)',
                  color: syncMode === 'push' ? '#059669' : 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {syncMode === 'push' ? <Server size={20} /> : <Laptop size={20} />}
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Destination</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {syncMode === 'push' ? 'Live AWS EC2 Cloud' : (classInfo.subject || classInfo.fileName)}
                  </div>
                </div>
              </div>
            </div>

            <div style={{
              background: 'var(--bg-input)',
              padding: '14px 16px',
              borderRadius: 12,
              marginBottom: 18,
              fontSize: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
              border: '1px solid var(--border)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>AWS Cloud Portal:</span>
                <span style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{cloudStatus?.cloudUrl || 'http://16.59.47.134'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Connection & Latency:</span>
                {cloudChecking ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
                    <LoadingSpinner size="sm" /> Checking AWS...
                  </span>
                ) : cloudStatus?.online ? (
                  <span style={{ color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                    Online & Ready {cloudStatus.latency !== undefined ? `(${cloudStatus.latency}ms)` : ''}
                  </span>
                ) : (
                  <span style={{ color: '#dc2626', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444' }} />
                    Offline / Standby
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Spreadsheet File:</span>
                <span style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{classInfo.fileName}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Enrolled Students:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{students.length} Students</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Safety Backup:</span>
                <span style={{ color: '#059669', fontWeight: 600, fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={13} /> Auto-archived in Grades_History/
                </span>
              </div>
            </div>

            {syncMode === 'pull' && (
              <div style={{ padding: '12px 16px', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 10, display: 'flex', alignItems: 'flex-start', gap: 10, color: '#92400e', fontSize: '0.8125rem', marginBottom: 16 }}>
                <AlertTriangle size={18} color="#d97706" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <strong style={{ display: 'block', marginBottom: 2 }}>Caution: Pulling Overwrites Offline File</strong>
                  <span>Pulling will download the version of this class from AWS and replace your offline spreadsheet. (A local backup snapshot is saved automatically).</span>
                </div>
              </div>
            )}

            <label style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: 14,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              cursor: 'pointer',
              marginBottom: 20
            }}>
              <input
                type="checkbox"
                checked={syncAuthorized}
                onChange={e => setSyncAuthorized(e.target.checked)}
                style={{ width: 18, height: 18, marginTop: 2, cursor: 'pointer', accentColor: 'var(--brand-600)' }}
              />
              <div style={{ fontSize: '0.85rem', lineHeight: 1.4 }}>
                <strong style={{ display: 'block', color: 'var(--text-main)', marginBottom: 2 }}>
                  {syncMode === 'pull'
                    ? 'I authorize pulling latest online Excel data to update my offline class file'
                    : 'I authorize pushing this class update to AWS Cloud'}
                </strong>
                <span style={{ color: 'var(--text-muted)' }}>
                  {syncMode === 'pull'
                    ? 'I confirm that this will update my offline class grade records with the online version.'
                    : 'I confirm that these grade records are ready to be published to the online server for student access.'}
                </span>
              </div>
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button className="btn btn-ghost" onClick={() => setSyncModalOpen(false)} disabled={syncing}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={!syncAuthorized || syncing}
                onClick={handleSyncClass}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                {syncing ? (
                  <><LoadingSpinner size="sm" /> {syncMode === 'pull' ? 'Pulling from AWS...' : 'Pushing to AWS...'}</>
                ) : syncMode === 'pull' ? (
                  <><CloudDownload size={16} /> Authorize & Pull from AWS</>
                ) : (
                  <><CloudUpload size={16} /> Authorize & Push to AWS</>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {/* Teacher Delete Class Modal */}
      {deleteModalOpen && (
        <TeacherDeleteClassModal
          classInfo={classInfo}
          onClose={() => setDeleteModalOpen(false)}
          onSuccess={(newReq) => {
            setCurrentDeletionReq(newReq);
          }}
        />
      )}
    </div>
  );
}

// ─── Templates Page ───────────────────────────────────────────────────────────
function TemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/teacher/templates').then(r => setTemplates(r.data.templates || [])).catch(() => toast.error('Failed to load templates.')).finally(() => setLoading(false));
  }, []);

  const handleDownloadTemplate = async (name) => {
    try {
      const response = await api.get(`/teacher/download-template/${encodeURIComponent(name)}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download template.');
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}><LoadingSpinner size="lg" /></div>;

  return (
    <div className="page-content fade-in">
      <h2 style={{ fontWeight: 800, marginBottom: 20 }}>Grade Templates</h2>
      {templates.length === 0 ? (
        <EmptyState icon={BookOpen} title="No templates available" description="The administrator has not uploaded any templates yet." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {templates.map((t, i) => (
            <div key={i} className="card" style={{ padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontWeight: 700 }}>{t.name}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                  {(t.size / 1024).toFixed(1)} KB • Last updated: {t.lastModified ? new Date(t.lastModified).toLocaleDateString() : '—'}
                </p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDownloadTemplate(t.name)}>
                <Download size={14} /> Download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Grades for a subject ─────────────────────────────────────────────────────
function SubjectGrades({ subject }) {
  const termNames = Object.keys(subject.terms || {});
  const [activeTab, setActiveTab] = useState(termNames.length > 0 ? termNames[0] : 'Term 1');
  const effectiveTab = termNames.includes(activeTab) ? activeTab : (termNames[0] || '');

  if (termNames.length === 0) return <div className="empty-state"><p className="empty-desc">No grade data available for this subject yet.</p></div>;

  const term = subject.terms[effectiveTab];
  if (!term) return null;

  const formatShortDate = (dateStr) => {
    if (!dateStr || dateStr === '—') return '—';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    return `${mm}/${dd}/${yy}`;
  };

  const renderScoreTable = (items, label) => {
    if (!items || items.length === 0) return <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontStyle: 'italic' }}>No {label} recorded.</p>;

    const hasWeights = items.some(i => typeof i.weight === 'number');
    const total = items.reduce((s, i) => s + (i.hps || 0), 0);
    const hasAnyScored = items.some(i => i.score !== null && i.score !== undefined && i.score !== '');
    const scored = items.reduce((s, i) => s + (i.score !== null && i.score !== undefined && i.score !== '' ? Number(i.score) : 0), 0);

    let finalPct = 0;
    if (hasWeights) {
      items.forEach(i => {
        if (i.score !== null && i.score !== undefined && i.score !== '') {
          const ps = i.hps > 0 ? (Number(i.score) / i.hps) * 100 : 0;
          finalPct += ps * (i.weight || 0);
        }
      });
    } else {
      finalPct = total > 0 ? (scored / total) * 100 : 0;
    }

    return (
      <div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Date</th>
                <th>Score</th>
                <th>Max</th>
                {hasWeights && <th>Weight</th>}
                <th>%</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => {
                const hasScore = item.score !== null && item.score !== undefined && item.score !== '';
                const pct = item.hps > 0 && hasScore ? Math.round((Number(item.score) / item.hps) * 100) : null;
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{item.label}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                      <span className="date-desktop">{item.date || '—'}</span>
                      <span className="date-mobile">{formatShortDate(item.date)}</span>
                    </td>
                    <td><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{hasScore ? item.score : '—'}</span></td>
                    <td style={{ color: 'var(--text-muted)' }}>{item.hps}</td>
                    {hasWeights && <td style={{ color: 'var(--text-muted)' }}>{typeof item.weight === 'number' ? `${Math.round(item.weight * 100)}%` : '—'}</td>}
                    <td>{pct !== null ? <span className={`badge ${pct >= 75 ? 'badge-success' : pct >= 50 ? 'badge-warning' : 'badge-error'}`}>{pct}%</span> : '—'}</td>
                  </tr>
                );
              })}
              <tr style={{ fontWeight: 700, background: 'var(--grad-soft)' }}>
                <td colSpan={2}><strong>Total</strong></td>
                <td><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{hasWeights ? '—' : scored}</span></td>
                <td>{hasWeights ? '—' : total}</td>
                {hasWeights && <td><strong>100%</strong></td>}
                <td>{hasAnyScored ? <span className="badge badge-brand">{Math.round(finalPct)}%</span> : '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Term Tabs */}
      <div className="tabs">
        {termNames.map(t => (
          <button key={t} className={`tab-btn ${effectiveTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>{t}</button>
        ))}
      </div>

      {term && (
        <>
          {/* Summary */}
          {subject.info?.templateType === 'tertiary' ? (
            (() => {
              const hasInitial = term.summary?.initialGrade !== undefined && term.summary?.initialGrade !== null && String(term.summary.initialGrade).trim() !== '';
              const fallbackInitial = ((term.summary?.wwWS || 0) + (term.summary?.ptWS || 0) + (term.summary?.examWS || 0));
              const hasAnyWS = (term.summary?.wwWS !== null && term.summary?.wwWS !== undefined) ||
                (term.summary?.ptWS !== null && term.summary?.ptWS !== undefined) ||
                (term.summary?.examWS !== null && term.summary?.examWS !== undefined);
              const displayInitial = hasInitial ? term.summary.initialGrade : (hasAnyWS ? fallbackInitial : null);
              const wwPct = Math.round((subject.info?.weights?.writtenOral ?? 0.2) * 100);
              const ptPct = Math.round((subject.info?.weights?.performanceTask ?? 0.3) * 100);
              const exPct = Math.round((subject.info?.weights?.termExam ?? 0.5) * 100);

              return (
                <div className="grid-5">
                  {[
                    { label: `Quizzes (${wwPct}% Wt)`, value: term.summary?.wwWS !== null && term.summary?.wwWS !== undefined ? `${Number(term.summary.wwWS).toFixed(2)}` : '—', icon: '📝' },
                    { label: `PT / Lab (${ptPct}% Wt)`, value: term.summary?.ptWS !== null && term.summary?.ptWS !== undefined ? `${Number(term.summary.ptWS).toFixed(2)}` : '—', icon: '🎯' },
                    { label: `Major Exam (${exPct}% Wt)`, value: term.summary?.examWS !== null && term.summary?.examWS !== undefined ? `${Number(term.summary.examWS).toFixed(2)}` : '—', icon: '📋' },
                    { label: 'Initial Grade', value: displayInitial !== null && displayInitial !== undefined ? `${Number(displayInitial).toFixed(2)}` : '—', icon: '📊', isInitial: true },
                    { label: 'Term Rating (EQV)', value: term.summary?.transmutedGrade ?? '—', icon: '🏆', isGrade: true },
                  ].map((s, i) => (
                    <div key={i} className="stat-card stat-card-sm" style={s.isInitial ? { background: 'var(--grad-soft)', border: '1px solid var(--brand-200)' } : s.isGrade ? { background: 'var(--grad-soft)', border: '1px solid var(--violet-200)' } : {}}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <span style={{ fontSize: '1.25rem', flexShrink: 0 }}>{s.icon}</span>
                        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: s.isInitial ? 'var(--brand-700)' : s.isGrade ? 'var(--violet-700)' : 'var(--text-muted)', lineHeight: 1.2, minWidth: 0, wordWrap: 'break-word' }}>{s.label}</p>
                      </div>
                      {s.isGrade ? <><div className="no-print"><GradePill grade={s.value} size="lg" /></div><p className="print-only stat-print-val">{s.value}</p></> : <p style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.25rem', color: s.isInitial ? 'var(--brand-700)' : 'inherit' }}>{s.value}</p>}
                    </div>
                  ))}
                </div>
              );
            })()
          ) : (
            <div className="grid-4">
              {[
                { label: 'Written Works', value: term.summary?.wwWS !== null ? `${term.summary.wwWS?.toFixed(2) ?? '—'}` : '—', icon: '📝' },
                { label: 'Performance Tasks', value: term.summary?.ptWS !== null ? `${term.summary.ptWS?.toFixed(2) ?? '—'}` : '—', icon: '🎯' },
                { label: 'Exams', value: term.summary?.examWS !== null ? `${term.summary.examWS?.toFixed(2) ?? '—'}` : '—', icon: '📋' },
                { label: 'Term Grade', value: term.summary?.transmutedGrade ?? '—', icon: '🏆', isGrade: true },
              ].map((s, i) => (
                <div key={i} className="stat-card stat-card-sm">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <span style={{ fontSize: '1.25rem', flexShrink: 0 }}>{s.icon}</span>
                    <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', lineHeight: 1.2, minWidth: 0, wordWrap: 'break-word' }}>{s.label}</p>
                  </div>
                  {s.isGrade ? <><div className="no-print"><GradePill grade={s.value} size="lg" /></div><p className="print-only stat-print-val">{s.value}</p></> : <p style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.25rem' }}>{s.value}</p>}
                </div>
              ))}
            </div>
          )}

          {/* Status banner if present */}
          {term.summary?.status && (
            (() => {
              const statStr = String(term.summary.status).toLowerCase();
              const hasGrade = term.summary.transmutedGrade !== null && term.summary.transmutedGrade !== undefined && term.summary.transmutedGrade !== '';

              if (!hasGrade || statStr.includes('hidden') || statStr.includes('progress') || statStr.includes('tba')) {
                return (
                  <div className="status-banner" style={{ padding: '12px 18px', borderRadius: 12, background: 'var(--brand-50)', border: '1px solid var(--brand-100)', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                    <div style={{ background: 'var(--brand-100)', padding: 6, borderRadius: '50%', display: 'flex' }}>
                      <Activity size={18} color="var(--brand-600)" />
                    </div>
                    <span style={{ fontWeight: 600, color: 'var(--brand-700)', fontSize: '0.875rem' }}>
                      Grades for this term are currently in progress or hidden by the instructor.
                    </span>
                  </div>
                );
              }

              const isPassed = statStr.includes('pass');

              return (
                <div className="status-banner" style={{ padding: '12px 18px', borderRadius: 12, background: isPassed ? '#ecfdf5' : '#fef2f2', border: `1px solid ${isPassed ? '#a7f3d0' : '#fecaca'}`, display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                  <div style={{ background: isPassed ? '#d1fae5' : '#fee2e2', padding: 6, borderRadius: '50%', display: 'flex' }}>
                    <Award size={18} color={isPassed ? '#059669' : '#dc2626'} />
                  </div>
                  <span style={{ fontWeight: 600, color: isPassed ? '#065f46' : '#991b1b', fontSize: '0.875rem' }}>
                    {isPassed ? 'Congratulations! You passed this term.' : 'You did not pass this term.'}
                  </span>
                </div>
              );
            })()
          )}

          {/* Detail sections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <h4 style={{ fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--violet-500)', display: 'inline-block' }} />
                Written Works
              </h4>
              {renderScoreTable(term.writtenWorks, 'written works')}
            </div>
            <div>
              <h4 style={{ fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--brand-500)', display: 'inline-block' }} />
                Performance Tasks
              </h4>
              {renderScoreTable(term.performanceTasks, 'performance tasks')}
            </div>
            {Object.keys(term.exams || {}).length > 0 && (
              <div>
                <h4 style={{ fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-success)', display: 'inline-block' }} />
                  Examinations
                </h4>
                {renderScoreTable(Object.values(term.exams), 'exams')}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function StudentsOverview() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [details, setDetails] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [showAllStudents, setShowAllStudents] = useState(false);

  useEffect(() => {
    api.get('/teacher/students')
      .then(r => setStudents(r.data.students || []))
      .catch((err) => {
        toast.error('Failed to load students. Did you restart the backend server?');
        console.error('API Error:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSelectStudent = async (studentNo) => {
    setSelectedStudent(studentNo);
    setDetailsLoading(true);
    try {
      const res = await api.get(`/teacher/students/${studentNo}`);
      setDetails(res.data);
    } catch {
      toast.error('Failed to load student details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const filtered = students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.studentNo.includes(search));

  return (
    <>
      <div className="card-body" style={{ padding: 0 }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
          <div className="search-wrapper no-print">
            <Search size={14} className="search-icon" />
            <input type="text" className="search-input" placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%' }} />
          </div>
        </div>
        {loading ? <div style={{ padding: 24, display: 'flex', justifyContent: 'center' }}><LoadingSpinner /></div> : (
          <>
            <div style={{ maxHeight: 400, overflow: 'auto' }}>
              <table className="data-table">
                <thead><tr><th>Name</th><th>Student No.</th><th>Status</th><th>Subjects Handled</th><th className="no-print">Action</th></tr></thead>
                <tbody>
                  {(showAllStudents ? filtered : filtered.slice(0, 50)).map((s, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 500 }}>{s.name}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem' }}>{s.studentNo}</td>
                      <td><span className={`badge ${s.status === 'suspended' ? 'badge-error' : 'badge-success'}`}>{s.status || 'active'}</span></td>
                      <td><span className="badge badge-neutral">{s.subjectCount}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => handleSelectStudent(s.studentNo)} title="View">
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.length > 50 && (
              <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                <span>Showing {showAllStudents ? filtered.length : Math.min(50, filtered.length)} of {filtered.length} students</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAllStudents(v => !v)}>
                  {showAllStudents ? 'Show First 50' : `Show All ${filtered.length}`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Modal open={!!selectedStudent} onClose={() => { setSelectedStudent(null); setDetails(null); setSelectedSubject(null); }} title={selectedSubject ? "Subject Details" : "Student Details"} size="lg">
        {detailsLoading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><LoadingSpinner size="lg" /></div> : details ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {selectedSubject ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                  <button className="btn btn-ghost btn-sm no-print" onClick={() => setSelectedSubject(null)} style={{ alignSelf: 'flex-start', marginBottom: -8 }}>← Back to overview</button>
                  <button
                    className="btn btn-secondary btn-sm no-print"
                    onClick={() => (window.desktopAPI?.printPage ? window.desktopAPI.printPage() : window.print())}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <Printer size={14} /> {window.desktopAPI?.isDesktop ? 'Print Report' : 'Print'}
                  </button>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{selectedSubject.info.subject}</h3>
                  <p style={{ color: 'var(--text-muted)' }}>{selectedSubject.info.section} • {details.student.name}</p>
                </div>
                <SubjectGrades subject={selectedSubject} />
              </>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', marginBottom: -10 }}>
                  <button
                    className="btn btn-secondary btn-sm no-print"
                    onClick={() => (window.desktopAPI?.printPage ? window.desktopAPI.printPage() : window.print())}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <Printer size={14} /> {window.desktopAPI?.isDesktop ? 'Print Report' : 'Print'}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div style={{ width: 64, height: 64, borderRadius: 16, background: 'var(--grad-main)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 700 }}>
                    {details.student.name.split(' ').map(p => p[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{details.student.name}</h3>
                    <p style={{ color: 'var(--text-muted)' }}>ID: {details.student.studentNo}</p>
                    <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: '0.875rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><BookOpen size={14} /> {details.student.subjects.length} Handled Subjects</span>
                    </div>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="card" style={{ padding: 16 }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12 }}>Contact Info</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.875rem' }}>
                      <p><strong>Contact No:</strong> {details.profile.contactNo || '—'}</p>
                      <p><strong>Address:</strong> {details.profile.address || '—'}</p>
                    </div>
                  </div>
                  <div className="card" style={{ padding: 16 }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12 }}>Guardian Info</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.875rem' }}>
                      <p><strong>Name:</strong> {details.profile.parentName || '—'}</p>
                      <p><strong>Contact No:</strong> {details.profile.parentContactNo || '—'}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>Academic Performance (Handled by You)</h4>
                  {(() => {
                    const allSubs = details?.student?.subjects || [];
                    if (allSubs.length === 0) return <p style={{ color: 'var(--text-muted)' }}>No handled subjects.</p>;
                    const shsSubs = allSubs.filter(s => s?.info?.templateType !== 'tertiary');
                    const collegeSubs = allSubs.filter(s => s?.info?.templateType === 'tertiary');

                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {shsSubs.length > 0 && (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)' }}>Senior High School (SHS) — 3 Terms</span>
                              <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>3 Terms: Term 1, Term 2, Term 3</span>
                            </div>
                            <div className="table-wrapper">
                              <table className="data-table">
                                <thead>
                                  <tr><th>Subject</th><th>Section</th><th>Term 1</th><th>Term 2</th><th>Term 3</th><th>Final</th><th>Remarks</th></tr>
                                </thead>
                                <tbody>
                                  {shsSubs.map((sub, i) => {
                                    const gs = sub?.gradingSummary || {};
                                    return (
                                      <tr key={i} onClick={() => setSelectedSubject(sub)} style={{ cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ fontWeight: 600, color: 'var(--brand-600)' }}>{sub.info.subject}</td>
                                        <td>{sub.info.section}</td>
                                        <td><GradePill grade={gs.term1 || sub.terms?.['Term 1']?.summary?.transmutedGrade} /></td>
                                        <td><GradePill grade={gs.term2 || sub.terms?.['Term 2']?.summary?.transmutedGrade} /></td>
                                        <td><GradePill grade={gs.term3 || sub.terms?.['Term 3']?.summary?.transmutedGrade} /></td>
                                        <td><GradePill grade={gs.finalGrade} /></td>
                                        <td>{gs.remarks ? <StatusBadge status={gs.remarks} /> : '—'}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {collegeSubs.length > 0 && (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--violet-700)' }}>Tertiary / College — 4 Terms</span>
                              <span className="badge badge-brand" style={{ fontSize: '0.7rem' }}>4 Terms: PRE, MID, PF, FIN</span>
                            </div>
                            <div className="table-wrapper">
                              <table className="data-table">
                                <thead>
                                  <tr><th>Course / Subject</th><th>Section</th><th>Prelims</th><th>Midterm</th><th>Pre-Finals</th><th>Finals</th><th>Final</th><th>Remarks</th></tr>
                                </thead>
                                <tbody>
                                  {collegeSubs.map((sub, i) => {
                                    const gs = sub?.gradingSummary || {};
                                    return (
                                      <tr key={i} onClick={() => setSelectedSubject(sub)} style={{ cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ fontWeight: 600, color: 'var(--violet-700)' }}>
                                          <div>{sub.info.subject}</div>
                                          {sub.info.code && <span className="tertiary-meta-chip" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>{sub.info.code}</span>}
                                        </td>
                                        <td>{sub.info.section}</td>
                                        <td><GradePill grade={gs.term1 || sub.terms?.['PRELIMS']?.summary?.transmutedGrade} /></td>
                                        <td><GradePill grade={gs.term2 || sub.terms?.['MIDTERM']?.summary?.transmutedGrade} /></td>
                                        <td><GradePill grade={gs.term3 || sub.terms?.['PRE-FINALS']?.summary?.transmutedGrade} /></td>
                                        <td><GradePill grade={gs.term4 || sub.terms?.['FINALS']?.summary?.transmutedGrade} /></td>
                                        <td><GradePill grade={gs.finalGrade} /></td>
                                        <td>{gs.remarks ? <StatusBadge status={gs.remarks} /> : '—'}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </>
            )}
          </div>
        ) : <EmptyState icon={Users} title="Error" description="Could not load student details." />}
      </Modal>
    </>
  );
}

// ─── Main Teacher Dashboard ───────────────────────────────────────────────────
export default function TeacherDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedClass, setSelectedClass] = useState(null);
  const page = location.pathname.replace('/teacher', '').replace('/', '') || 'classes';

  const nav = [
    { icon: LayoutDashboard, label: 'My Classes', active: !selectedClass && (page === 'classes' || page === ''), onClick: () => { setSelectedClass(null); navigate('/teacher'); } },
    { icon: Users, label: 'Students', active: !selectedClass && page === 'students', onClick: () => { setSelectedClass(null); navigate('/teacher/students'); } },
    { icon: BookOpen, label: 'Templates', active: !selectedClass && page === 'templates', onClick: () => { setSelectedClass(null); navigate('/teacher/templates'); } },
  ];

  return (
    <AppLayout navItems={nav} role="teacher">
      <Routes>
        <Route path="/" element={
          <>
            <PageHeader
              title={selectedClass ? (selectedClass.subject || selectedClass.fileName?.replace('.xlsx', '')) : 'My Classes'}
              subtitle={selectedClass ? `${selectedClass.section} — ${selectedClass.studentCount} students` : 'Manage your grade sheets'}
            />
            {selectedClass ? (
              <ClassDetailPage classInfo={selectedClass} onBack={() => setSelectedClass(null)} />
            ) : (
              <ClassListPage onSelectClass={setSelectedClass} />
            )}
          </>
        } />
        <Route path="/students" element={
          <>
            <PageHeader title="Students" subtitle="View performance of students you handle" />
            <div className="page-content fade-in"><div className="card"><div className="card-header"><h3 style={{ fontSize: '1rem' }}>Students Overview</h3></div><StudentsOverview /></div></div>
          </>
        } />
        <Route path="/templates" element={
          <>
            <PageHeader title="Templates" subtitle="Download grade sheet templates from the admin" />
            <TemplatesPage />
          </>
        } />
        <Route path="*" element={<Navigate to="/teacher" replace />} />
      </Routes>
    </AppLayout>
  );
}
