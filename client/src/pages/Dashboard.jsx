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
    <div className="home">
      {/* Top bar: brand on the left, user and logout on the right */}
      <header className="home-top">
        <div className="home-brand">
          <span className="home-brand-icon">🏠</span>
          <div>
            <h1>Listify</h1>
            <p>Family To-Do Lists</p>
          </div>
        </div>

        <div className="home-user">
          <div className="home-user-text">
            <span>Hi, {user?.username}</span>
            <small>Family code: {user?.family_code}</small>
          </div>
          <button className="logout-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      {error && <div className="auth-error home-error">{error}</div>}

      <main className="venue-grid">
        {loading && <div className="home-status">Loading venues...</div>}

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

      <footer className="home-footer">
        👨‍👩‍👧‍👦 Keeping track of what matters for our home. ♡
      </footer>

      {showModal && (
        <div className="modal-overlay">
          <div className="task-modal task-modal-pastel">
            <button className="modal-close" onClick={() => setShowModal(false)}>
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
              <button className="cancel-button" onClick={() => setShowModal(false)}>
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