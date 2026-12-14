export function attachVisibilityGuard(videoElement) {
  if (!videoElement) return () => { };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      videoElement.pause();
    } else if (videoElement.src) {
      videoElement.play().catch(() => { });
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}