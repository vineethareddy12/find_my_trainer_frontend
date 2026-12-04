import React from 'react';

export interface VideoPlayerProps {
  src: string;
  title?: string;
  poster?: string;
  className?: string;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  title,
  poster,
  className = '',
}) => {
  return (
    <div className={`w-full max-w-full overflow-hidden rounded-card border border-brand-border bg-black ${className}`}>
      <video
        src={src}
        poster={poster}
        title={title}
        controls
        preload="metadata"
        className="w-full aspect-video object-contain"
      />
    </div>
  );
};
