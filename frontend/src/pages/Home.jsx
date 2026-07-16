import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, MailCheck, PackageCheck, ShieldCheck, Sparkles, Truck, Users } from 'lucide-react';
import { api } from '../api';
import { categories as fallbackCategories, plants as fallbackPlants, packagesData } from '../data/fallbackData';
import PlantCard from '../components/PlantCard';
import PackageCard from '../components/PackageCard';

const CATEGORY_IMAGES = {
  'indoor-plants': '/images/categories/indoor-plants.jpg',
  'flowering-plants': '/images/categories/flowering-plants.jpg',
  'succulents': '/images/categories/succulents.jpg',
  'outdoor-plants': '/images/categories/outdoor-plants.jpg'
};

export default function Home() {
  const [categories, setCategories] = useState(fallbackCategories);
  const [plants, setPlants] = useState(fallbackPlants.slice(-4).reverse());
  const [packages, setPackages] = useState(packagesData);

  useEffect(() => {
    api.get('/categories').then(setCategories).catch(() => {});
    api.get('/plants').then((data) => setPlants(data.slice(0, 4))).catch(() => {});
    api.get('/packages').then((data) => setPackages(data.slice(0, 3))).catch(() => {});
  }, []);

  return (
    <main>
      <section className="hero hero-advanced">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={17} /> Fresh plants for modern homes</span>
            <h1>Grow a greener life with <span>NatureBloom</span> Plant Nursery</h1>
            <p>Buy real indoor plants, flowering plants, succulents and discount plant packages with package videos, care guides, secure cart and order confirmation email support.</p>
            <div className="hero-actions">
              <Link to="/plants" className="primary-btn">Start Shopping <ArrowRight size={18} /></Link>
              <Link to="/packages" className="outline-btn">View Packages</Link>
              <Link to="/care-guides" className="outline-btn">Care Guides</Link>
            </div>
            <div className="hero-stats">
              <b>1200+<small>Happy Customers</small></b><b>80+<small>Plant Varieties</small></b><b>24h<small>Order Support</small></b>
            </div>
          </div>
          <div className="hero-card hero-card-stack">
            <img src="/images/categories/indoor-plants.jpg" alt="plants" />
            <div className="floating-card"><Leaf /> Free care guide with every plant</div>
            <div className="floating-card second"><MailCheck /> Email after successful order</div>
          </div>
        </div>
      </section>

      <section className="container feature-flow">
        <div><Leaf /><h3>1. Select Plants</h3><p>Add plants or packages to the cart without logging in.</p></div>
        <div><Users /><h3>2. Login or Register</h3><p>Create an account or sign in before entering delivery details and payment.</p></div>
        <div><PackageCheck /><h3>3. Fill Delivery Details</h3><p>Enter delivery info and choose your payment method after login.</p></div>
        <div><MailCheck /><h3>4. Pay & Track</h3><p>Place the order and receive payment and delivery email updates.</p></div>
      </section>

      <section className="container section">
        <div className="section-head"><span>Categories</span><h2>Choose plants by your space</h2><Link to="/plants">View all</Link></div>
        <div className="category-grid">
          {categories.map((cat) => (
            <Link className="category-card" to={`/plants?category=${cat.slug}`} key={cat.id}>
              <div className="category-image-wrapper">
                <img
                  src={CATEGORY_IMAGES[cat.slug] || cat.image_url || '/images/categories/indoor-plants.svg'}
                  alt={cat.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fallbackUsed) {
                      e.currentTarget.dataset.fallbackUsed = '1';
                      e.currentTarget.src = cat.image_url || '/images/categories/indoor-plants.svg';
                    } else {
                      e.currentTarget.src = '/images/categories/indoor-plants.svg';
                    }
                  }}
                />
              </div>
              <div className="category-content">
                <h3>{cat.name}</h3>
                <p>{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="soft-bg">
        <div className="container section">
          <div className="section-head"><span>Best sellers</span><h2>Healthy plants ready for delivery</h2><Link to="/plants">Shop all plants</Link></div>
          <div className="product-grid">{plants.map((p) => <PlantCard key={p.id} plant={p} />)}</div>
        </div>
      </section>

      <section className="container section package-section-highlight">
        <div className="section-head"><span>Discount Bundles</span><h2>Plant packages with video preview</h2><Link to="/packages">View packages</Link></div>
        <div className="package-grid">{packages.map((p) => <PackageCard key={p.id} pack={p} />)}</div>
      </section>

      <section className="container trust-grid">
        <div><Truck /><h3>Islandwide delivery</h3><p>Fast delivery and safe plant packaging.</p></div>
        <div><ShieldCheck /><h3>Healthy plants</h3><p>Quality checked plants from nursery stock.</p></div>
        <div><Users /><h3>Care support</h3><p>Simple care guides for every plant.</p></div>
      </section>
    </main>
  );
}
