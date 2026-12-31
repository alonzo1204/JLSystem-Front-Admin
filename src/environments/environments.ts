export const environment = {
  production: false,
  //apiUrl: "http://localhost:3000/api", // LOCAL
  apiUrl: "https://jlsystem-back-production.up.railway.app/api", // URL del BACKEND DESPLEGADO

  /**
   * Botones de acceso visibles en la web publicada: "google", "facebook".
   * Agregar cada uno recién cuando esté activado en Firebase Authentication y
   * el backend lo acepte. En desarrollo se muestran siempre.
   */
  socialProviders: ["google", "facebook"] as string[],
};
