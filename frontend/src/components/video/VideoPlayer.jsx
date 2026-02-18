import { useEffect, useRef, useState } from "react";
import videojs from "video.js";
import "video.js/dist/video-js.css";

export const VideoPlayer = ({
  src,
  poster,
  captions = [],
  onTimeUpdate,
  onEnded,
}) => {
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!playerRef.current && videoRef.current) {
      const videoElement = videoRef.current;

      const player = (playerRef.current = videojs(
        videoElement,
        {
          controls: true,
          responsive: true,
          fluid: true,
          preload: "auto",
          poster: poster,
          playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2],
          controlBar: {
            volumePanel: {
              inline: false,
            },
          },
        },
        () => {
          setIsReady(true);
        }
      ));

      // Add source
      if (src) {
        player.src({
          src: src,
          type: src.includes(".m3u8") ? "application/x-mpegURL" : "video/mp4",
        });
      }

      // Add captions
      captions.forEach((caption) => {
        player.addRemoteTextTrack(
          {
            kind: "captions",
            label: caption.language.toUpperCase(),
            srclang: caption.language,
            src: caption.url,
          },
          false
        );
      });

      // Event listeners
      if (onTimeUpdate) {
        player.on("timeupdate", () => {
          onTimeUpdate({
            currentTime: player.currentTime(),
            duration: player.duration(),
            percentage: (player.currentTime() / player.duration()) * 100,
          });
        });
      }

      if (onEnded) {
        player.on("ended", onEnded);
      }
    }
  }, [src, poster, captions, onTimeUpdate, onEnded]);

  useEffect(() => {
    const player = playerRef.current;

    return () => {
      if (player && !player.isDisposed()) {
        player.dispose();
        playerRef.current = null;
      }
    };
  }, []);

  return (
    <div data-vjs-player className="rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        className="video-js vjs-big-play-centered vjs-theme-fantasy"
      />
    </div>
  );
};
