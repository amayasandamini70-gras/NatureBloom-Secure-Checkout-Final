import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackagePlus, Tag, Eye, Leaf } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function PackageCard({ pack }) {
  const { addToCart } = useCart();
  const [hovered, setHovered] = useState(false);
  const [added, setAdded] = useState(false);

  function handleAdd(e) {
    e.preventDefault();
    addToCart(pack, 'package');
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <article
      className="package-card package-card-v2"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Media */}
      <div className="pkcard-media">
        <img
          src={pack.image_url}
          alt={pack.name}
          className={hovered ? 'zoomed' : ''}
          onError={(event) => { event.currentTarget.src = '/images/categories/indoor-plants.svg'; }}
        />


        {/* Badges */}
        <div className="pkcard-badges">
          <span className="pkcard-discount"><Tag size={12} /> {pack.discount_percent || 10}% OFF</span>
          {/* video badge removed as requested */}
        </div>

        {/* View Details overlay */}
        <Link to={`/packages/${pack.id}`} className={`pkcard-overlay-btn ${hovered ? 'visible' : ''}`}>
          <Eye size={15} /> View Details
        </Link>
      </div>

      {/* Info */}
      <div className="pkcard-body">
        <Link to={`/packages/${pack.id}`} className="pkcard-title-link">
          <h3>{pack.name}</h3>
        </Link>
        <p className="pkcard-subtitle">{pack.subtitle || pack.description}</p>

        {/* Plant chips */}
        {pack.items?.length > 0 && (
          <div className="pkcard-plants">
            {pack.items.slice(0, 4).map((i, idx) => (
              <span key={i.id || i.plant_id || idx}>
                <Leaf size={10} /> {i.name} ×{i.quantity || 1}
              </span>
            ))}
            {pack.items.length > 4 && <span className="more-chip">+{pack.items.length - 4} more</span>}
          </div>
        )}

        {/* Price + CTA */}
        <div className="pkcard-footer">
          <div className="pkcard-price">
            <strong>Rs. {Number(pack.price).toLocaleString()}</strong>
            {pack.original_price > 0 && (
              <small>Rs. {Number(pack.original_price).toLocaleString()}</small>
            )}
          </div>
          <button
            className={`pkcard-add-btn ${added ? 'added' : ''}`}
            onClick={handleAdd}
          >
            <PackagePlus size={15} />
            {added ? 'Added!' : 'Add Pack'}
          </button>
        </div>
      </div>
    </article>
  );
}
