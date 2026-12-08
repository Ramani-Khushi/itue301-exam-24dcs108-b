import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const today = new Date().toISOString().slice(0, 10);

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedInfo, setBookedInfo] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      try {
        const response = await fetch(`${API_BASE}/doctors`);
        const result = await response.json();
        if (!ignore && response.ok) {
          const list = result.data || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch {
        if (!ignore) {
          setError('Unable to load doctors list. Please refresh the page.');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive payable fee during render instead of storing in separate state
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedInfo(null);

    if (!doctorId) {
      setError('Please select a doctor.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Could not book appointment.');
        return;
      }

      setBookedInfo(data.data);
    } catch {
      setError('Network error while booking appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container narrow">
      <div className="page-header">
        <span className="eyebrow">Schedule Visit</span>
        <h1>Book an Appointment</h1>
        <p className="panel-subtitle">
          Choose a specialist, preferred date, and 30-minute consultation slot.
        </p>
      </div>

      <div className="panel-card">
        {loadingDoctors ? (
          <div className="loading-state">Loading available doctors…</div>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            {error && <div className="alert alert-error">{error}</div>}

            {bookedInfo && (
              <div className="alert alert-success">
                <strong>Appointment Confirmed!</strong> Reference Number:{' '}
                <span className="mono-code">{bookedInfo.appointmentNo}</span> · Payable
                Fee: ₹{bookedInfo.fee}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="doctorId">Select Doctor</label>
              <select
                id="doctorId"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Choose a doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="date">Appointment Date</label>
                <input
                  id="date"
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Visit Type</label>
              <div className="radio-group">
                <label className={visitType === 'in-person' ? 'radio-card active' : 'radio-card'}>
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <div>
                    <strong>In-Person Visit</strong>
                    <span>Standard clinic consultation</span>
                  </div>
                </label>

                <label className={visitType === 'video' ? 'radio-card active' : 'radio-card'}>
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <div>
                    <strong>Video Consultation</strong>
                    <span>80% of consultation fee</span>
                  </div>
                </label>
              </div>
            </div>

            <div className="fee-banner">
              <span>Payable fee: ₹{payableFee}</span>
              {selectedDoctor && visitType === 'video' && (
                <small>20% video discount applied</small>
              )}
            </div>

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Booking Slot…' : 'Confirm Appointment'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

export default BookAppointmentPage;
