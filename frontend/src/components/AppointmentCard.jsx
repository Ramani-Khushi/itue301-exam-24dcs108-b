const STATUS_STYLES = {
  booked: { backgroundColor: '#DBEAFE', color: '#1D4ED8', borderColor: '#BFDBFE' },
  'checked-in': { backgroundColor: '#CCFBF1', color: '#0F766E', borderColor: '#99F6E4' },
  'in-consultation': { backgroundColor: '#FFEDD5', color: '#C2410C', borderColor: '#FED7AA' },
  completed: { backgroundColor: '#DCFCE7', color: '#15803D', borderColor: '#BBF7D0' },
  cancelled: { backgroundColor: '#F1F5F9', color: '#475569', borderColor: '#E2E8F0' },
};

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillStyle = STATUS_STYLES[status] || STATUS_STYLES.booked;

  return (
    <article className="appointment-card">
      <div className="card-header">
        <div>
          <span className="mono-code">{appointmentNo}</span>
          <h3 className="card-doctor">{doctorName}</h3>
        </div>
        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-pill" style={pillStyle}>
            {status}
          </span>
        </div>
      </div>

      <div className="card-meta-grid">
        <div className="meta-item">
          <span className="meta-label">Date</span>
          <span className="meta-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Time Slot</span>
          <span className="meta-value mono-text">{timeSlot}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Visit Type</span>
          <span className="meta-value capitalize">{visitType}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Fee</span>
          <span className="meta-value mono-text">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="card-actions">
          <button
            type="button"
            className="btn-danger-outline"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default AppointmentCard;
