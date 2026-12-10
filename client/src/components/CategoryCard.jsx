import { Link } from "react-router-dom";

function CategoryCard({ id, name }) {
  return (
    <Link to={`/category/${id}`} className="venue-card">
      <span className="venue-card-name">{name}</span>
      <span className="venue-card-arrow">→</span>
    </Link>
  );
}

export default CategoryCard;