/**
 * WMTSProvider.js
 *
 *
 */

import { MapProvider } from "modules/gis/lib/geo-three.module.js";
import { extent3857 } from "modules/gis/io/WMSProvider.js";

		
function createEmptyTile(tileSize)
{
  return new Promise((resolve) =>
  {
    const c = document.createElement("canvas");
    c.width = c.height = tileSize;
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = c.toDataURL("image/png");
  });
}
class WMTSProvider extends MapProvider
{
  constructor(
    baseUrl = "",
    layer = "",
    tileMatrixSet = "",
    style = "default",
    format = "image/png",
    minZoom = 7,
    maxZoom = 19
  )
  {
    super();
    this.baseUrl = baseUrl;
    this.layer = layer;
    this.tileMatrixSet = tileMatrixSet;
    this.style = style;
    this.format = format;
    this.matrixPrefix = "";
    this.tileSize = 256;

    const parsedMin = Number.isInteger(minZoom) && minZoom >= 0 ? minZoom : 7;
    const parsedMax = Number.isInteger(maxZoom) && maxZoom >= parsedMin ? maxZoom : 19;

    this.minZoom = parsedMin;
    this.maxZoom = parsedMax;
    this.bounds = [];
  }

  getMetaData()
  {
    return {
      minZoom: this.minZoom,
      maxZoom: this.maxZoom,
      tileSize: this.tileSize
    };
  }

  fetchTile(zoom, x, y)
  {
    try
    {
      if (zoom < this.minZoom)
      {
        return createEmptyTile(this.tileSize);
      }

      if (zoom > this.maxZoom)
      {
        throw new Error(`Zoom ${zoom} out of range`);
      }

      if (this.bounds?.length === 4)
      {
        const [minx, miny, maxx, maxy] = extent3857(zoom, x, y);
        const [bx0, by0, bx1, by1] = this.bounds;
        if (maxx < bx0 || maxy < by0 || minx > bx1 || miny > by1)
        {
          return createEmptyTile(this.tileSize);
        }
      }

      const tileMatrix = `${this.matrixPrefix || ""}${zoom}`;
      let requestUrl;

      if (this.baseUrl.includes("{z}"))
      {
        requestUrl = this.baseUrl
          .replaceAll("{z}", tileMatrix)
          .replaceAll("{x}", x)
          .replaceAll("{y}", y)
          .replaceAll("{layer}", this.layer)
          .replaceAll("{style}", this.style || "default")
          .replaceAll("{tileMatrixSet}", this.tileMatrixSet || "MON3857NW");
      }
      else
      {
        const url = new URL(this.baseUrl, window.location.origin);
        url.searchParams.set("SERVICE", "WMTS");
        url.searchParams.set("VERSION", "1.0.0");
        url.searchParams.set("REQUEST", "GetTile");
        url.searchParams.set("LAYER", this.layer);
        url.searchParams.set("STYLE", this.style || "default");
        url.searchParams.set("TILEMATRIXSET", this.tileMatrixSet || "MON3857NW");
        url.searchParams.set("TILEMATRIX", tileMatrix);
        url.searchParams.set("TILEROW", y);
        url.searchParams.set("TILECOL", x);
        url.searchParams.set("FORMAT", this.format || "image/png");
        requestUrl = url.toString();
      }

      return new Promise((resolve) =>
      {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(createEmptyTile(this.tileSize));
        img.src = requestUrl;
      });
    }
    catch (err)
    {
      return Promise.reject(err);
    }
  }
}

export { WMTSProvider };