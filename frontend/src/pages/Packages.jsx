import { useEffect, useState } from 'react';
import { api } from '../api';
import { packagesData } from '../data/fallbackData';
import PackageCard from '../components/PackageCard';

export default function Packages() {
  const [packages, setPackages] = useState(packagesData);
  useEffect(() => { api.get('/packages').then(setPackages).catch(() => {}); }, []);
  return (
    <main className="container page">
      <div className="page-hero small"><span>Special Offers</span><h1>Plant Packages</h1><p>Ready-made plant bundles with 3 or 4 plants, discount price, real images, care details and videos.</p></div>
      <div className="package-grid large">{packages.map((p) => <PackageCard key={p.id} pack={p} />)}</div>
    </main>
  );
}
