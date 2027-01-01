import { of, throwError } from "rxjs";
import type { VehicleService } from "@core/services/vehicle.service";
import { MotoList } from "./moto.store";

const rows = [
  { id: 3, name: "a", brand: "Ktm", model: "Duke 390", price: 15000, mileage: null, year: 2021, district: "Lima - Lima - Breña", imgUrls: [] },
  { id: 2, name: "b", brand: "KTM", model: "RC 200", price: 9000, mileage: 500, year: 2024, imgUrls: [] },
  { id: 1, name: "c", brand: "Honda", model: "CB", price: 5000, mileage: 90000, year: 2018, imgUrls: [] },
];

describe("MotoList", () => {
  const list = (source = of(rows)) => {
    const result = new MotoList("used", { getUsedPublicVehicleList: () => source } as unknown as VehicleService);
    result.load();
    return result;
  };
  const ids = (from: MotoList) => from.results().map(({ id }) => id);

  it("agrupa marcas y combina los filtros", () => {
    const motos = list();
    expect(motos.brands()).toEqual([{ name: "KTM", count: 2 }, { name: "Honda", count: 1 }]);
    motos.brand.set("KTM");
    motos.range.set(1);
    expect(ids(motos)).toEqual([2]);
    motos.clear();
    expect(ids(motos)).toEqual([3, 2, 1]);
  });

  it("busca sin importar tildes ni el orden de las palabras", () => {
    const motos = list();
    motos.query.set("brena ktm");
    expect(ids(motos)).toEqual([3]);
  });

  it("al ordenar por kilometraje deja al final las que no lo indican", () => {
    const motos = list();
    motos.order.set("km");
    expect(ids(motos)).toEqual([2, 1, 3]);
  });

  it("avisa si no pudo cargar", () => {
    expect(list(throwError(() => new Error())).status()).toBe("error");
  });
});
