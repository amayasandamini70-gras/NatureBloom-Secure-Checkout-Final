import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../api';
import { categories as fallbackCategories, plants as fallbackPlants } from '../data/fallbackData';
import PlantCard from '../components/PlantCard';

export default function Plants() {
  const [params, setParams] = useSearchParams();
  const activeCategory = params.get('category') || 'all';
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState(fallbackCategories);
  const [plants, setPlants] = useState(fallbackPlants);

  useEffect(() => { api.get('/categories').then(setCategories).catch(() => {}); }, []);
  useEffect(() => {
    const qs = new URLSearchParams();
    if (activeCategory !== 'all') qs.set('category', activeCategory);
    if (search) qs.set('search', search);
    api.get(`/plants?${qs}`).then(setPlants).catch(() => {});
  }, [activeCategory, search]);

  const title = useMemo(() => activeCategory === 'all' ? 'All plants' : categories.find((c) => c.slug === activeCategory)?.name || 'Plants', [activeCategory, categories]);

  return (
    <main className="container page">
      <div className="page-hero small"><span>NatureBloom Collection</span><h1>{title}</h1><p>Real nursery-style plant cards with prices, stock, care summaries and cart ordering.</p></div>
      <div className="shop-tools">
        <div className="search-box"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search plant name..." /></div>
        <div className="chips"><button className={activeCategory === 'all' ? 'active' : ''} onClick={() => setParams({})}>All</button>{categories.map((c) => <button key={c.id} className={activeCategory === c.slug ? 'active' : ''} onClick={() => setParams({ category: c.slug })}>{c.name}</button>)}</div>
      </div>
      <div className="product-grid">{plants.map((p) => <PlantCard plant={p} key={p.id} />)}</div>
    </main>
  );
}
