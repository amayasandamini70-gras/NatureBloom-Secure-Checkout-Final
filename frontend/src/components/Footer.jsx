import { Leaf, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h2><Leaf /> NatureBloom</h2>
          <p>NatureBloom Plant Nursery helps customers buy healthy plants, plant packages and simple care guides online.</p>
        </div>
        <div>
          <h4>Contact</h4>
          <p><MapPin size={16} /> Kurunegala, Sri Lanka</p>
          <p><Phone size={16} /> 077 123 4567</p>
          <p><Mail size={16} /> hello@naturebloom.lk</p>
        </div>
        <div>
          <h4>Services</h4>
          <p>Indoor plants</p><p>Outdoor plants</p><p>Discount plant packages</p><p>Plant care guides</p>
        </div>
      </div>
      <div className="footer-bottom">© 2026 NatureBloom Plant Nursery Management System</div>
    </footer>
  );
}
