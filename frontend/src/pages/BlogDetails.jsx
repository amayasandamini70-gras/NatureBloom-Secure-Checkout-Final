import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { blogPosts } from '../data/fallbackData';

export default function BlogDetails() {
  const { slug } = useParams();
  const [post, setPost] = useState(() => blogPosts.find((p) => p.slug === slug) || blogPosts[0]);
  useEffect(() => { api.get(`/blog/${slug}`).then(setPost).catch(() => {}); }, [slug]);
  return <main className="container page blog-detail"><img src={post.image_url} /><span>{post.author}</span><h1>{post.title}</h1><p>{post.content}</p></main>;
}
