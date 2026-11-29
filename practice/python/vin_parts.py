"""Procedural VIN-to-parts selection algorithm for the practice assignment."""

import re
import sys


VEHICLES = [
    {
        "id": "vehicle-golf-iv-16-2000",
        "vin": "WVWZZZ1JZXW000001",
        "make": "Volkswagen",
        "model": "Golf IV",
        "year": 2000,
        "engine": "1.6 бензин",
    }
]

PARTS = [
    {"id": "p-101", "name": "Фильтр масляный", "brand": "MANN-FILTER", "price": 890, "stock": 12, "vehicle_id": "vehicle-golf-iv-16-2000"},
    {"id": "p-204", "name": "Фильтр воздушный", "brand": "Bosch", "price": 1240, "stock": 7, "vehicle_id": "vehicle-golf-iv-16-2000"},
    {"id": "p-305", "name": "Тормозные колодки передние", "brand": "TRW", "price": 3490, "stock": 4, "vehicle_id": "vehicle-golf-iv-16-2000"},
    {"id": "p-406", "name": "Свеча зажигания", "brand": "NGK", "price": 620, "stock": 0, "vehicle_id": "vehicle-golf-iv-16-2000"},
]


def normalize_vin(vin):
    """Trim whitespace and normalize VIN to uppercase."""
    return vin.strip().upper()


def validate_vin(vin):
    """Accept 17 ASCII letters/digits, excluding I, O and Q."""
    return re.fullmatch(r"[A-HJ-NPR-Z0-9]{17}", normalize_vin(vin)) is not None


def find_vehicle(vin, vehicles):
    """Find a vehicle with an exact normalized VIN match."""
    normalized = normalize_vin(vin)
    for vehicle in vehicles:
        if vehicle["vin"] == normalized:
            return vehicle
    return None


def find_available_parts(vehicle_id, parts):
    """Return only in-stock parts explicitly associated with the vehicle."""
    result = []
    for part in parts:
        if part["vehicle_id"] == vehicle_id and part["stock"] > 0:
            result.append(part)
    return result


def search_parts_by_vin(vin, vehicles, parts):
    """Return a result dictionary or a stable user-facing error."""
    normalized = normalize_vin(vin)
    if not validate_vin(normalized):
        return {"error": "VIN должен содержать 17 символов и не включать I, O или Q."}

    vehicle = find_vehicle(normalized, vehicles)
    if vehicle is None:
        return {"error": "Автомобиль по этому VIN не найден в демонстрационном наборе."}

    return {"vehicle": vehicle, "parts": find_available_parts(vehicle["id"], parts)}


def main():
    vin = sys.argv[1] if len(sys.argv) > 1 else input("Введите VIN: ")
    result = search_parts_by_vin(vin, VEHICLES, PARTS)
    if "error" in result:
        print(result["error"])
        return 1

    vehicle = result["vehicle"]
    print(f"Автомобиль: {vehicle['make']} {vehicle['model']}, {vehicle['year']} г., {vehicle['engine']}")
    print("Доступные совместимые детали:")
    for part in result["parts"]:
        print(f"- {part['name']} ({part['brand']}): {part['price']} руб.; остаток {part['stock']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
