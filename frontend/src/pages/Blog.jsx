import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { blogPosts } from '../data/fallbackData';

export default function Blog() {
  const [posts, setPosts] = useState(blogPosts);
  useEffect(() => { api.get('/blog').then(setPosts).catch(() => {}); }, []);
  return (
    <main className="container page">
      <div className="page-hero small"><span>Plant Stories</span><h1>NatureBloom Blog</h1><p>Blog posts for plant care, nursery tips and home garden ideas.</p></div>
      <div className="blog-grid">{posts.map((p) => <Link to={`/blog/${p.slug}`} className="blog-card" key={p.id}><img src={p.image_url} /><div><span>{p.author}</span><h3>{p.title}</h3><p>{p.excerpt}</p></div></Link>)}</div>
    </main>
  );
}
