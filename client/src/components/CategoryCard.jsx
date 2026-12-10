import { Link } from "react-router-dom";

function CategoryCard({ id, name, taskCount = 0 }) {
  const count = Number(taskCount || 0);

  return (
    <Link to={`/category/${id}`} className="venue-card">
      <span className="venue-card-name">{name}</span>

      <span className="venue-card-count">
        {count} {count === 1 ? "task" : "tasks"}
      </span>

      <span className="venue-card-arrow">→</span>
    </Link>
  );
}

export default CategoryCard;