import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function DoctorPanel() {
  const { user, role } = useAuth();

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <section className="page-container narrow">
      <div className="page-header">
        <span className="eyebrow">Clinician Workspace</span>
        <h1>Doctor Panel</h1>
        <p className="panel-subtitle">Signed in as {user?.name}</p>
      </div>

      <div className="panel-card">
        <h2>Patient Visit Status Updates</h2>
        <p className="panel-subtitle">
          Placeholder for clinical workflow transitions (booked → checked-in →
          in-consultation → completed) and doctor availability management via{' '}
          <code>PATCH /api/v1/appointments/:id/status</code> and{' '}
          <code>PATCH /api/v1/doctors/:id</code>.
        </p>
      </div>
    </section>
  );
}

export default DoctorPanel;
