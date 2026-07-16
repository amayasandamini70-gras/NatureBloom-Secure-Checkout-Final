import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2, Droplets, Leaf, ShoppingCart, Sun,
  ThermometerSun, ChevronRight, ChevronLeft, X, Star, Sprout, Info, BookOpen, Film
} from 'lucide-react';
import { api } from '../api';
import { plants as fallbackPlants } from '../data/fallbackData';
import { useCart } from '../context/CartContext';
import MediaPlayer from '../components/MediaPlayer';

export default function PlantDetails() {
  const { slug } = useParams();
  const [plant, setPlant] = useState(() => fallbackPlants.find(p => p.slug === slug) || fallbackPlants[0]);
  const [selectedImage, setSelectedImage] = useState('');
  const [activeTab, setActiveTab] = useState('care');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    api.get(`/plants/${slug}`).then(data => {
      if (!active) return;
      setPlant(data);
      setSelectedImage(data.image_url || '');
    }).catch(err => active && setError(err.message));
    return () => { active = false; };
  }, [slug]);

  function handleAdd() {
    addToCart(plant, 'plant');
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  const price = plant.discount_price || plant.price;
  const savings = plant.discount_price ? Number(plant.price) - Number(plant.discount_price) : 0;

  const gallery = [];
  if (plant.image_url) gallery.push({ src: plant.image_url, label: 'Main' });
  (plant.images || []).forEach((img, i) => {
    if (img.image_url && !gallery.some(g => g.src === img.image_url)) {
      gallery.push({ src: img.image_url, label: `Photo ${i + 2}` });
    }
  });

  const displaySrc = selectedImage || plant.image_url;
  const tabs = [
    { key: 'care', label: 'Care Guide', icon: Leaf },
    { key: 'details', label: 'Plant Info', icon: Info },
    ...(plant.care_guide ? [{ key: 'guide', label: 'Full Guide', icon: BookOpen }] : []),
    ...(plant.video_url || plant.care_guide?.video_url ? [{ key: 'video', label: 'Care Video', icon: Film }] : []),
  ];

  return (
    <main className="container page">
      {error && <div className="alert-error">{error}</div>}

      <nav className="pkd-breadcrumb">
        <Link to="/">Home</Link><ChevronRight size={14} />
        <Link to="/plants">Plants</Link><ChevronRight size={14} />
        <span>{plant.name}</span>
      </nav>

      <div className="pkd-grid">
        <div className="pkd-media-col">
          <div className="pkd-main-img-wrap">
            <img
              key={displaySrc}
              src={displaySrc || plant.image_url}
              alt={plant.name}
              className="pkd-main-img"
              onError={(e) => { e.currentTarget.src = '/images/categories/indoor-plants.svg'; }}
              onClick={() => {
                const idx = gallery.findIndex(g => g.src === (selectedImage || plant.image_url));
                setLightboxIndex(idx >= 0 ? idx : 0);
                setLightboxOpen(true);
              }}
            />
            {savings > 0 && <span className="pkd-savings-badge">Save Rs. {savings.toLocaleString()}</span>}
          </div>

          {gallery.length > 1 && (
            <div className="pld-thumb-row">
              {gallery.map((item, i) => (
                <button
                  key={`${item.src}-${i}`}
                  className={`pld-thumb ${displaySrc === item.src ? 'active' : ''}`}
                  onClick={() => setSelectedImage(item.src)}
                >
                  <img src={item.src} alt={item.label} />
                </button>
              ))}
            </div>
          )}

          <div style={{ marginTop: 18 }} className="pld-care-quick">
            <div><Sun size={18} /><span>Sunlight</span><b>{plant.sunlight || 'Bright indirect'}</b></div>
            <div><Droplets size={18} /><span>Water</span><b>{plant.watering || 'Weekly'}</b></div>
            <div><ThermometerSun size={18} /><span>Humidity</span><b>{plant.humidity || 'Medium'}</b></div>
            <div><Sprout size={18} /><span>Difficulty</span><b>{plant.difficulty || 'Easy'}</b></div>
          </div>

          {(plant.video_url || plant.care_guide?.video_url) && (
            <div className="pkd-video-box plant-care-video-box">
              <div className="pkd-video-header"><Film size={18}/><span>{plant.name} Care Video</span></div>
              <MediaPlayer url={plant.video_url || plant.care_guide?.video_url} poster={plant.image_url} title={`${plant.name} care video`} className="pkd-video" />
            </div>
          )}
        </div>

        <div className="pkd-info-col">
          <div className="pkd-eyebrow"><span className="status-pill">{plant.category_name || 'Plant'}</span></div>
          <h1 className="pkd-title">{plant.name}</h1>
          {plant.scientific_name && <p className="pkd-subtitle">{plant.scientific_name}</p>}

          <div className="pkd-stars">
            {[1,2,3,4,5].map(s => <Star key={s} size={16} fill="#f9a825" color="#f9a825" />)}
            <span>4.7 (18 reviews)</span>
          </div>

          <p style={{ color: 'var(--text)', lineHeight: 1.8 }}>{plant.description}</p>

          <div className="pkd-price-block">
            <strong className="pkd-price">Rs. {Number(price).toLocaleString()}</strong>
            {plant.price && <span className="pkd-original">Rs. {Number(plant.price).toLocaleString()}</span>}
            {savings > 0 && <span className="pkd-you-save">You save Rs. {savings.toLocaleString()}</span>}
          </div>

          <div className="pkd-stock">
            {plant.stock > 0
              ? <><CheckCircle2 size={15} color="#22c55e" /> In Stock — {plant.stock} available</>
              : <span style={{color:'#ef4444'}}>Out of Stock</span>
            }
          </div>

          <div className="pkd-actions" style={{ marginTop: 8 }}>
            <button
              className={`pkd-add-btn ${added ? 'added' : ''}`}
              onClick={handleAdd}
              disabled={plant.stock < 1}
            >
              {added
                ? <><CheckCircle2 size={18} /> Added to Cart!</>
                : <><ShoppingCart size={17} /> Add to Cart</>
              }
            </button>
            <Link to="/cart" className="pkd-view-cart-btn">
              View Cart
            </Link>
          </div>

          <div className="pkd-tabs" style={{ marginTop: 12 }}>
            {['details','care','guide','video'].filter(k => (k !== 'guide' || plant.care_guide) && (k !== 'video' || plant.video_url || plant.care_guide?.video_url)).map(tab => (
              <button
                key={tab}
                className={`pkd-tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'details' && <Info size={14} />}
                {tab === 'care' && <Leaf size={14} />}
                {tab === 'guide' && <BookOpen size={14} />}
                {tab === 'video' && <Film size={14} />}
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="pkd-tab-content">
            {activeTab === 'details' && (
              <div className="pkd-tab-panel">
                <p>{plant.description}</p>
                <div className="pkd-features">
                  <ul>
                    <li><CheckCircle2 size={15} /> Soil: {plant.soil || 'Well-draining soil'}</li>
                    <li><CheckCircle2 size={15} /> Sunlight: {plant.sunlight || 'Bright indirect'}</li>
                    <li><CheckCircle2 size={15} /> Watering: {plant.watering || 'Once per week'}</li>
                    <li><CheckCircle2 size={15} /> Difficulty: {plant.difficulty || 'Easy'}</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'care' && (
              <div className="pkd-tab-panel">
                <ul className="pkd-features">
                  <li><CheckCircle2 size={15} /> Soil: {plant.soil || 'Well-draining soil'}</li>
                  <li><CheckCircle2 size={15} /> Sunlight: {plant.sunlight || 'Bright indirect'}</li>
                  <li><CheckCircle2 size={15} /> Watering: {plant.watering || 'Once per week'}</li>
                </ul>
              </div>
            )}

            {activeTab === 'guide' && plant.care_guide && (
              <div className="pkd-tab-panel">
                <p>{plant.care_guide.guide_text}</p>
              </div>
            )}

            {activeTab === 'video' && (plant.video_url || plant.care_guide?.video_url) && (
              <div className="pkd-tab-video">
                <MediaPlayer url={plant.video_url || plant.care_guide?.video_url} poster={plant.image_url} title={`${plant.name} care guide`} className="pkd-tab-video-player" />
                <p>Watch this care video for watering, light and maintenance guidance.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {lightboxOpen && (
        <div className="lightbox-overlay" onClick={() => setLightboxOpen(false)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close" onClick={() => setLightboxOpen(false)}><X size={18} /></button>
            <button className="lightbox-prev" onClick={() => setLightboxIndex((i) => (i - 1 + gallery.length) % gallery.length)}><ChevronLeft size={24} /></button>
            <img src={gallery[lightboxIndex]?.src} alt={plant.name} />
            <button className="lightbox-next" onClick={() => setLightboxIndex((i) => (i + 1) % gallery.length)}><ChevronRight size={24} /></button>
          </div>
        </div>
      )}
    </main>
  );
}
