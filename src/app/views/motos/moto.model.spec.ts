import type { Vehicle } from "@/app/models/vehicle.model";
import { brandName, placeName, toMoto } from "./moto.model";

const vehicle = (data: Partial<Vehicle> & { createdAt?: string }) =>
  ({ id: 1, name: "Ana", brand: "Honda", price: 100, imgUrls: [], ...data }) as Vehicle;

describe("toMoto", () => {
  it("une las marcas escritas de distintas formas", () => {
    expect(["Ktm", "KTM", "tvs", "Cf moto", "Cfmoto", "YAMAHA"].map(brandName)).toEqual([
      "KTM", "KTM", "TVS", "CFMOTO", "CFMOTO", "Yamaha",
    ]);
  });

  it("muestra el distrito y, fuera de Lima, el departamento", () => {
    expect(placeName("Lima - Lima - San Martin De Porres")).toBe("San Martin de Porres");
    expect(placeName("La Libertad - Trujillo - Trujillo")).toBe("Trujillo, La Libertad");
    expect(placeName("Ica - Ica - Ica")).toBe("Ica");
    expect(placeName("Los Olivos")).toBe("Los Olivos");
    expect(placeName(null)).toBe("");
  });

  it("recupera la marca del modelo y no repite el año", () => {
    const moto = toMoto(vehicle({ brand: "", model: "CF MOTO LITE 250 NK 2025 ", year: 2025 }), "new");
    expect(moto.title).toBe("CFMOTO LITE 250 NK 2025");
  });

  it("publica las usadas en soles y las nuevas en dólares", () => {
    const price = "5202.24" as unknown as number;
    expect(toMoto(vehicle({ price }), "new").priceText).toBe("US$ 5,202.24");
    expect(toMoto(vehicle({ price }), "new").otherPriceText).toBe("S/ 18,729");
    expect(toMoto(vehicle({ price: 55000 }), "used").priceText).toBe("S/ 55,000");
  });

  it("marca como recientes solo las usadas de las últimas semanas", () => {
    const now = Date.parse("2027-01-01");
    expect(toMoto(vehicle({ createdAt: "2026-12-25" }), "used", now).recent).toBeTrue();
    expect(toMoto(vehicle({ createdAt: "2026-10-25" }), "used", now).recent).toBeFalse();
  });
});
