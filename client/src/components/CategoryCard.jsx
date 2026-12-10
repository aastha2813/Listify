import { useEffect, useState } from "react";
import CategoryCard from "../components/CategoryCard";
import { useAuth } from "../auth/AuthContext";

const API_URL = import.meta.env.VITE_API_URL;

function Dashboard() {
  const { user, logout } = useAuth();

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("listify_token")}`,
    "Content-Type": "application/json",
  });

  // Load this family's venues from the server
  useEffect(() => {
    const loadVenues = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/venues`, {
          headers: authHeaders(),
        });

        if (!response.ok) {
          throw new Error("Could not load venues.");
        }

        setVenues(await response.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadVenues();
  }, []);

  const openModal = () => {
    setNewName("");
    setError("");
    setShowModal(true);
  };

  const handleAddVenue = async () => {
    if (newName.trim() === "") {
      setError("Please enter a venue name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`${API_URL}/api/venues`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ name: newName.trim() }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Could not add venue.");
      }

      setVenues((current) => [...current, data]);
      setShowModal(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard">

      {/* Decorative background shapes */}
      <div className="dashboard-decoration decoration-left"></div>
      <div className="dashboard-decoration decoration-right"></div>

      {/* Centered Header */}
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <span className="brand-icon">🏠</span>

          <div>
            <h1>Listify</h1>
            <p>Family To-Do Lists</p>
          </div>
        </div>
      </header>

      {/* Greeting and logout */}
      <div className="dashboard-user-bar">
        <span>
          Hi, {user?.username} · Family code: {user?.family_code}
        </span>

        <button className="logout-btn" onClick={logout}>
          Log out
        </button>
      </div>

      {error && <div className="auth-error dashboard-error">{error}</div>}

      {/* Venue cards */}
      <main className="category-container">
        {loading && <div className="loading-tasks">Loading venues...</div>}

        {!loading &&
          venues.map((venue) => (
            <CategoryCard
              key={venue.category_id}
              id={venue.category_id}
              name={venue.category_name}
            />
          ))}

        {!loading && (
          <button className="add-venue-card" onClick={openModal}>
            <span className="add-venue-plus">+</span>
            <span>Add Venue</span>
          </button>
        )}
      </main>

      {/* Family Footer */}
      <div className="dashboard-footer">
        <span className="footer-family-icon">👨‍👩‍👧‍👦</span>

        <span>Keeping track of what matters for our home.</span>

        <span className="footer-heart">♡</span>
      </div>

      {/* Add venue modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="task-modal task-modal-pastel">
            <button
              className="modal-close"
              onClick={() => setShowModal(false)}
            >
              ×
            </button>

            <div className="modal-icon">🏷️</div>

            <h2>Add New Venue</h2>
            <p>Give it a name, like Big Bazaar or Kitchen.</p>

            {error && <div className="task-error">{error}</div>}

            <label className="modal-label">
              Venue name
              <input
                className="task-input"
                type="text"
                placeholder="e.g. Big Bazaar"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={50}
                autoFocus
              />
            </label>

            <div className="modal-buttons">
              <button
                className="cancel-button"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>

              <button
                className="modal-add-button"
                onClick={handleAddVenue}
                disabled={saving}
              >
                {saving ? "Adding..." : "Add Venue"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Dashboard;