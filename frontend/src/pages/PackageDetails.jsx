import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BadgePercent, PackagePlus, PlayCircle, Leaf,
  ChevronRight, Star, ShoppingCart, CheckCircle2, Info, Film
} from 'lucide-react';
import { api } from '../api';
import { packagesData } from '../data/fallbackData';
import { useCart } from '../context/CartContext';
import MediaPlayer from '../components/MediaPlayer';

export default function PackageDetails() {
  const { id } = useParams();
  const [pack, setPack] = useState(
    () => packagesData.find((p) => String(p.id) === String(id)) || packagesData[0]
  );
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('details');
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    api.get(`/packages/${id}`)
      .then((data) => active && setPack(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [id]);

  function handleAdd() {
    addToCart(pack, 'package');
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  const savings = pack.original_price
    ? Number(pack.original_price) - Number(pack.price)
    : 0;

  return (
    <main className="container page">
      {error && <div className="alert-error">{error}</div>}

      {/* Breadcrumb */}
      <nav className="pkd-breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <Link to="/packages">Packages</Link>
        <ChevronRight size={14} />
        <span>{pack.name}</span>
      </nav>

      <div className="pkd-grid">
        {/* LEFT — Media column */}
        <div className="pkd-media-col">
          <div className="pkd-main-img-wrap">
            <img className="pkd-main-img" src={pack.image_url} alt={pack.name} onError={(event) => { event.currentTarget.src = '/images/categories/indoor-plants.svg'; }} />
            {savings > 0 && (
              <span className="pkd-savings-badge">Save Rs. {savings.toLocaleString()}</span>
            )}
          </div>

          {/* Video player */}
          {pack.video_url && (
            <div className="pkd-video-box">
              <div className="pkd-video-header">
                <Film size={18} />
                <span>Package Care Video</span>
              </div>
              <MediaPlayer url={pack.video_url} poster={pack.image_url} title={`${pack.name} care video`} className="pkd-video" />
            </div>
          )}
        </div>

        {/* RIGHT — Info column */}
        <div className="pkd-info-col">
          {/* Eyebrow */}
          <div className="pkd-eyebrow">
            <span className="pkd-discount-pill">
              <BadgePercent size={14} /> {pack.discount_percent}% Package Discount
            </span>
            {pack.video_url && (
              <span className="pkd-video-pill">
                <PlayCircle size={14} /> Includes Video
              </span>
            )}
          </div>

          <h1 className="pkd-title">{pack.name}</h1>
          {pack.subtitle && <p className="pkd-subtitle">{pack.subtitle}</p>}

          {/* Stars placeholder */}
          <div className="pkd-stars">
            {[1,2,3,4,5].map(s => <Star key={s} size={16} fill="#f9a825" color="#f9a825" />)}
            <span>4.8 (24 reviews)</span>
          </div>

          {/* Price */}
          <div className="pkd-price-block">
            <strong className="pkd-price">Rs. {Number(pack.price).toLocaleString()}</strong>
            {pack.original_price > 0 && (
              <>
                <span className="pkd-original">Rs. {Number(pack.original_price).toLocaleString()}</span>
                <span className="pkd-you-save">You save Rs. {savings.toLocaleString()}</span>
              </>
            )}
          </div>

          {/* Add to Cart */}
          <div className="pkd-actions">
            <button
              className={`pkd-add-btn ${added ? 'added' : ''}`}
              onClick={handleAdd}
            >
              {added
                ? <><CheckCircle2 size={18} /> Added to Cart!</>
                : <><PackagePlus size={18} /> Add Package to Cart</>
              }
            </button>
            <Link to="/cart" className="pkd-view-cart-btn">
              <ShoppingCart size={17} /> View Cart
            </Link>
          </div>

          {/* Tab switcher */}
          <div className="pkd-tabs">
            {['details', 'plants', 'video'].filter(t => t !== 'video' || pack.video_url).map(tab => (
              <button
                key={tab}
                className={`pkd-tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'details' && <Info size={14} />}
                {tab === 'plants' && <Leaf size={14} />}
                {tab === 'video' && <Film size={14} />}
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="pkd-tab-content">
            {activeTab === 'details' && (
              <div className="pkd-tab-panel">
                <p>{pack.description}</p>
                <ul className="pkd-features">
                  <li><CheckCircle2 size={15} /> {pack.discount_percent}% discount on individual plant prices</li>
                  <li><CheckCircle2 size={15} /> Carefully selected plants that grow well together</li>
                  <li><CheckCircle2 size={15} /> Free care guide included with every package</li>
                  {pack.video_url && <li><CheckCircle2 size={15} /> Video preview included</li>}
                  <li><CheckCircle2 size={15} /> Stock: {pack.stock || 'Available'} units</li>
                </ul>
              </div>
            )}

            {activeTab === 'plants' && (
              <div className="pkd-plants-grid">
                {pack.items?.length > 0
                  ? pack.items.map((item) => (
                    <Link
                      to={`/plants/${item.slug}`}
                      key={item.id || item.plant_id}
                      className="pkd-plant-card"
                    >
                      <img src={item.image_url} alt={item.name} onError={(event) => { event.currentTarget.src = '/images/categories/indoor-plants.svg'; }} />
                      <div>
                        <b>{item.name}</b>
                        <span>Qty: {item.quantity || 1}</span>
                      </div>
                    </Link>
                  ))
                  : <p className="no-items">No plants listed for this package.</p>
                }
              </div>
            )}

            {activeTab === 'video' && pack.video_url && (
              <div className="pkd-tab-video">
                <MediaPlayer url={pack.video_url} poster={pack.image_url} title={`${pack.name} full video`} className="pkd-tab-video-player" />
                <p>Watch this relevant care video for the plants included in the package.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
