export interface HomeContent {
  bannerDesktopUrl: string;
  bannerMobileUrl: string;
  galleryImages: string[];
  /** Eventos del carrusel principal, en el orden en que se muestran */
  eventIds: number[];
}

/** Se usa mientras el admin no haya guardado nada o si el backend no responde */
export const DEFAULT_HOME_CONTENT: Readonly<HomeContent> = {
  bannerDesktopUrl: "assets/img-webp/Nuevo_Flyer_Home.jpeg",
  bannerMobileUrl: "assets/img-webp/Nuevo_Flyer_Home_cuadrado.png",
  galleryImages: [
    "assets/img-webp/1.webp",
    "assets/img-webp/2.webp",
    "assets/img-webp/3.webp",
  ],
  eventIds: [45],
};
