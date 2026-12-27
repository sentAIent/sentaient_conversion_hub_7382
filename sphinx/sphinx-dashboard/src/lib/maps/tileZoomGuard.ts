// Shared MapLibre tile URL zoom guard.
// Prevents upstream HTTP 200 placeholder tiles ("Zoom Level Not Supported" from RainViewer,
// "Map data not yet available" from Esri Dark Gray) and HTTP 400 out-of-range tiles (NASA GIBS)
// from ever displaying on screen across Web, Embed, and Mobile Capacitor apps.

export const RAINVIEWER_RADAR_MAX_ZOOM = 7;
export const RAINVIEWER_SATELLITE_MAX_ZOOM = 5;

export const TRANSPARENT_TILE_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export function guardTileRequestUrl(url: string): string {
  if (!url) return url;

  if (url.includes('tilecache.rainviewer.com')) {
    const match = url.match(/\/(?:256|512)\/(\d+)\/\d+\/\d+\//);
    if (match) {
      const z = Number(match[1]);
      const maxZ =
        url.includes('/satellite/') || url.includes('/infrared/')
          ? RAINVIEWER_SATELLITE_MAX_ZOOM
          : RAINVIEWER_RADAR_MAX_ZOOM;
      if (Number.isFinite(z) && z > maxZ) {
        return TRANSPARENT_TILE_DATA_URL;
      }
    }
  }

  if (url.includes('gibs.earthdata.nasa.gov') && url.includes('GoogleMapsCompatible_Level9/')) {
    const match = url.match(/GoogleMapsCompatible_Level9\/(\d+)\//);
    if (match) {
      const z = Number(match[1]);
      if (Number.isFinite(z) && z > 9) {
        return TRANSPARENT_TILE_DATA_URL;
      }
    }
  }

  if (
    url.includes('server.arcgisonline.com') &&
    (url.includes('World_Dark_Gray_Base/MapServer/tile/') ||
      url.includes('World_Dark_Gray_Reference/MapServer/tile/'))
  ) {
    const match = url.match(/\/tile\/(\d+)\//);
    if (match) {
      const z = Number(match[1]);
      if (Number.isFinite(z) && z > 16) {
        return TRANSPARENT_TILE_DATA_URL;
      }
    }
  }

  return url;
}
