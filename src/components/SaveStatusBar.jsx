/**
 * SaveStatusBar Component
 *
 * Visual indicator for save status with contextual states:
 * - Saving: spinner with "Saving..." message
 * - Error: warning with error message and retry button
 * - Dirty: orange dot with "Unsaved changes" and save now button
 * - Saved: green checkmark with "Last saved {timeAgo}"
 * - Default: hidden (no bar shown)
 */

/**
 * Format ISO timestamp to relative time string.
 *
 * @param {string} isoString - ISO timestamp
 * @returns {string} Formatted time string
 */
function formatTimeAgo(isoString) {
  const now = new Date();
  const savedAt = new Date(isoString);
  const diffSeconds = Math.floor((now - savedAt) / 1000);

  if (diffSeconds < 60) {
    return 'just now';
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  // More than 24 hours - show formatted time
  return savedAt.toLocaleTimeString();
}

/**
 * SaveStatusBar Component
 *
 * @param {object} props
 * @param {boolean} props.isDirty - Unsaved changes exist
 * @param {boolean} props.isSaving - Save in progress
 * @param {string|null} props.saveError - Last save error message
 * @param {string|null} props.lastSavedAt - ISO timestamp of last successful save
 * @param {function} props.onRetry - Callback to retry failed save
 * @param {function} props.onManualSave - Callback to trigger immediate save
 */
export function SaveStatusBar({
  isDirty,
  isSaving,
  saveError,
  lastSavedAt,
  onRetry,
  onManualSave,
}) {
  // State priority order: Saving > Error > Dirty > Saved > Hidden

  // 1. Saving state
  if (isSaving) {
    return (
      <div className="save-status-bar saving">
        <div className="spinner-small"></div>
        <span className="status-message">Saving...</span>
      </div>
    );
  }

  // 2. Error state
  if (saveError) {
    const truncatedError = saveError.length > 80
      ? saveError.substring(0, 80) + '...'
      : saveError;

    return (
      <div className="save-status-bar error">
        <span className="status-icon">⚠</span>
        <span className="status-message">{truncatedError}</span>
        <button onClick={onRetry}>Retry</button>
      </div>
    );
  }

  // 3. Dirty state (unsaved changes)
  if (isDirty) {
    return (
      <div className="save-status-bar dirty">
        <span className="status-icon">●</span>
        <span className="status-message">Unsaved changes</span>
        <button onClick={onManualSave}>Save now</button>
      </div>
    );
  }

  // 4. Saved state (show last saved timestamp)
  if (lastSavedAt) {
    return (
      <div className="save-status-bar saved">
        <span className="status-icon">✓</span>
        <span className="status-message">Last saved {formatTimeAgo(lastSavedAt)}</span>
      </div>
    );
  }

  // 5. Default state - no bar shown
  return null;
}
