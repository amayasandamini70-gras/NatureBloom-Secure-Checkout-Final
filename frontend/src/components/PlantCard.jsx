import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Sun, Droplets, Eye, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function PlantCard({ plant }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const price = plant.discount_price || plant.price;
  const hasDiscount = plant.discount_price && Number(plant.discount_price) < Number(plant.price);
  const discountPct = hasDiscount
    ? Math.round((1 - Number(plant.discount_price) / Number(plant.price)) * 100)
    : 0;

  function handleAdd(e) {
    e.preventDefault();
    addToCart(plant, 'plant');
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <article
      className="plant-card-v2"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Media */}
      <div className="plc-media">
        <img
          src={plant.image_url}
          alt={plant.name}
          className={hovered ? 'zoomed' : ''}
          onError={e => { e.target.src = '/images/categories/indoor-plants.jpg'; }}
        />

        {/* Discount badge */}
        {hasDiscount && (
          <span className="plc-discount-badge">{discountPct}% OFF</span>
        )}

        {/* View Details overlay */}
        <Link
          to={`/plants/${plant.slug}`}
          className={`plc-view-btn ${hovered ? 'visible' : ''}`}
        >
          <Eye size={14} /> View Details
        </Link>
      </div>

      {/* Body */}
      <div className="plc-body">
        <span className="plc-category">{plant.category_name || 'Plant'}</span>
        <Link to={`/plants/${plant.slug}`} className="plc-name-link">
          <h3>{plant.name}</h3>
        </Link>
        {plant.scientific_name && (
          <p className="plc-scientific">{plant.scientific_name}</p>
        )}

        {/* Care tags */}
        <div className="plc-care-tags">
          <span><Sun size={11} /> {plant.sunlight || 'Bright'}</span>
          <span><Droplets size={11} /> {plant.watering || 'Weekly'}</span>
        </div>

        {/* Stars */}
        <div className="plc-stars">
          {[1,2,3,4,5].map(s => (
            <Star key={s} size={11} fill="#f9a825" color="#f9a825" />
          ))}
        </div>

        {/* Price + CTA */}
        <div className="plc-footer">
          <div className="plc-price">
            <strong>Rs. {Number(price).toLocaleString()}</strong>
            {hasDiscount && (
              <small>Rs. {Number(plant.price).toLocaleString()}</small>
            )}
          </div>
          <button
            className={`plc-add-btn ${added ? 'added' : ''}`}
            onClick={handleAdd}
          >
            <ShoppingCart size={14} />
            {added ? 'Added!' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
