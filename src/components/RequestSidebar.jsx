/**
 * RequestSidebar Component
 *
 * Displays scrollable list of unassigned coach requests
 * with count badge and empty state handling.
 */

import { RequestCard } from './RequestCard.jsx';

/**
 * RequestSidebar component
 * @param {object} props
 * @param {Array} props.requests - Array of unassigned request objects
 * @param {number} props.totalCount - Total number of requests (assigned + unassigned)
 */
export function RequestSidebar({ requests, totalCount }) {
  return (
    <div className="request-sidebar">
      <h3>
        Unassigned Requests
        <span className="request-count-badge">
          {requests.length} of {totalCount}
        </span>
      </h3>

      {requests.length === 0 ? (
        <div className="sidebar-empty">
          All requests have been assigned!
        </div>
      ) : (
        <div className="request-list">
          {requests.map((request, index) => (
            <RequestCard
              key={request.id || request.teamName || index}
              request={request}
            />
          ))}
        </div>
      )}
    </div>
  );
}
