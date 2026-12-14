/**
 * WMTSProvider.js
 *
 *
 */

import { MapProvider } from "modules/gis/lib/geo-three.module.js";

class WMTSProvider extends MapProvider
{
  constructor(
    baseUrl = "",
    layer = "",
    tileMatrixSet = "MON3857NW",
    style = "default",
    format = "image/png"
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
    this.minZoom = 7;
    this.maxZoom = 19;
    this.bounds = [];
  }

  fetchTile(zoom, x, y)
  {
    try
    {
      if (zoom < this.minZoom)
      {
        return new Promise((resolve) =>
        {
          const c = document.createElement("canvas");
          c.width = c.height = this.tileSize;
          const img = new Image();
          img.onload = () => resolve(img);
          img.src = c.toDataURL("image/png");
        });
      }

      if (zoom > this.maxZoom)
      {
        throw new Error(`Zoom ${zoom} out of range`);
      }

      const tileMatrix = `${this.matrixPrefix || ""}${zoom}`;
      let requestUrl;

      if (this.baseUrl.includes("{z}"))
      {
        requestUrl = this.baseUrl
          .replace("{z}", tileMatrix)
          .replace("{x}", x)
          .replace("{y}", y)
          .replace("{layer}", this.layer)
          .replace("{style}", this.style)
          .replace("{tileMatrixSet}", this.tileMatrixSet);
      }
      else
      {
        const url = new URL(this.baseUrl);
        url.searchParams.set("SERVICE", "WMTS");
        url.searchParams.set("VERSION", "1.0.0");
        url.searchParams.set("REQUEST", "GetTile");
        url.searchParams.set("LAYER", this.layer);
        url.searchParams.set("STYLE", this.style || "default");
        url.searchParams.set("TILEMATRIXSET", this.tileMatrixSet || "GMAP");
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
        img.onerror = () =>
        {
          const c = document.createElement("canvas");
          c.width = c.height = this.tileSize;
          const emptyImg = new Image();
          emptyImg.onload = () => resolve(emptyImg);
          emptyImg.src = c.toDataURL("image/png");
        };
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