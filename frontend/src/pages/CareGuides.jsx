import { useEffect, useState } from 'react';
import { Droplets, Scissors, Sun } from 'lucide-react';
import { api } from '../api';
import MediaPlayer from '../components/MediaPlayer';

export default function CareGuides() {
  const [guides, setGuides] = useState([]);
  useEffect(() => { api.get('/care-guides').then(setGuides).catch(() => {}); }, []);
  return (
    <main className="container page">
      <div className="page-hero small"><span>Care Guides</span><h1>Plant Care Video Guides</h1><p>Separate care guide details for each plant with watering, sunlight, pruning and common problems.</p></div>
      <div className="guide-grid">{guides.map((g) => <article className="guide-card" key={g.id}><img src={g.image_url} alt={g.plant_name || g.title} onError={(event) => { event.currentTarget.src = '/images/categories/indoor-plants.svg'; }} /><div><h3>{g.title}</h3><p>{g.guide_text}</p><div className="guide-points"><span><Droplets />{g.watering}</span><span><Sun />{g.sunlight}</span><span><Scissors />{g.pruning}</span></div>{g.video_url && <MediaPlayer url={g.video_url} poster={g.image_url} title={`${g.title} video`} className="guide-video" />}</div></article>)}</div>
    </main>
  );
}
