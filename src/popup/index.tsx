import "~style.css"

import archivoUrl from "url:~assets/fonts/archivo-latin.woff2"

import { PopupApp } from "~components/popup-app"

const archivo = new FontFace("Archivo", `url(${archivoUrl})`, { weight: "100 900" })
archivo.load().then((font) => document.fonts.add(font)).catch(() => undefined)

export default PopupApp
