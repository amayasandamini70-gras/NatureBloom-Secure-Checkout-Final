function getYouTubeEmbedUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}` : '';
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) return url;
      const id = parsed.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (parsed.pathname.startsWith('/shorts/')) {
        const shortId = parsed.pathname.split('/')[2];
        return shortId ? `https://www.youtube.com/embed/${shortId}` : '';
      }
    }
  } catch {
    return '';
  }
  return '';
}

export default function MediaPlayer({ url, poster, title = 'Plant care video', className = '' }) {
  if (!url) return null;
  const embedUrl = getYouTubeEmbedUrl(url);

  if (embedUrl) {
    return (
      <div className="media-player-shell">
        <div className={`media-embed ${className}`.trim()}>
          <iframe
            src={embedUrl}
            title={title}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <a className="media-source-link" href={url} target="_blank" rel="noreferrer">
          Open this care video on YouTube
        </a>
      </div>
    );
  }

  return (
    <video
      className={className}
      src={url}
      controls
      muted
      poster={poster}
      preload="metadata"
    />
  );
}
