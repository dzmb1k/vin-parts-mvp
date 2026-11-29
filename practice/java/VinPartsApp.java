import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/** Object-oriented VIN-to-parts selection example for the practice assignment. */
public class VinPartsApp {
    private static final Pattern VIN_PATTERN = Pattern.compile("[A-HJ-NPR-Z0-9]{17}");

    static final class Vehicle {
        private final String id;
        private final String vin;
        private final String make;
        private final String model;
        private final int year;
        private final String engine;

        Vehicle(String id, String vin, String make, String model, int year, String engine) {
            this.id = id;
            this.vin = vin;
            this.make = make;
            this.model = model;
            this.year = year;
            this.engine = engine;
        }
    }

    static final class Part {
        private final String id;
        private final String name;
        private final String brand;
        private final int price;
        private final int stock;
        private final String vehicleId;

        Part(String id, String name, String brand, int price, int stock, String vehicleId) {
            this.id = id;
            this.name = name;
            this.brand = brand;
            this.price = price;
            this.stock = stock;
            this.vehicleId = vehicleId;
        }
    }

    static final class Catalog {
        private final Map<String, Vehicle> vehiclesByVin = new HashMap<>();
        private final Map<String, List<Part>> partsByVehicleId = new HashMap<>();

        void addVehicle(Vehicle vehicle) {
            vehiclesByVin.put(vehicle.vin, vehicle);
        }

        void addPart(Part part) {
            partsByVehicleId.computeIfAbsent(part.vehicleId, key -> new ArrayList<>()).add(part);
        }

        Vehicle findVehicle(String normalizedVin) {
            return vehiclesByVin.get(normalizedVin);
        }

        List<Part> findAvailableParts(String vehicleId) {
            List<Part> available = new ArrayList<>();
            for (Part part : partsByVehicleId.getOrDefault(vehicleId, List.of())) {
                if (part.stock > 0) available.add(part);
            }
            return available;
        }
    }

    static final class SearchResult {
        private final Vehicle vehicle;
        private final List<Part> parts;
        private final String error;

        private SearchResult(Vehicle vehicle, List<Part> parts, String error) {
            this.vehicle = vehicle;
            this.parts = parts;
            this.error = error;
        }

        static SearchResult success(Vehicle vehicle, List<Part> parts) {
            return new SearchResult(vehicle, parts, null);
        }

        static SearchResult failure(String error) {
            return new SearchResult(null, List.of(), error);
        }

        boolean isSuccessful() { return error == null; }
    }

    static final class VinPartsService {
        private final Catalog catalog;

        VinPartsService(Catalog catalog) {
            this.catalog = catalog;
        }

        SearchResult search(String rawVin) {
            String vin = rawVin.trim().toUpperCase(Locale.ROOT);
            if (!VIN_PATTERN.matcher(vin).matches()) {
                return SearchResult.failure("VIN должен содержать 17 символов и не включать I, O или Q.");
            }
            Vehicle vehicle = catalog.findVehicle(vin);
            if (vehicle == null) {
                return SearchResult.failure("Автомобиль по этому VIN не найден в демонстрационном наборе.");
            }
            return SearchResult.success(vehicle, catalog.findAvailableParts(vehicle.id));
        }
    }

    private static Catalog createDemoCatalog() {
        Catalog catalog = new Catalog();
        String vehicleId = "vehicle-golf-iv-16-2000";
        catalog.addVehicle(new Vehicle(vehicleId, "WVWZZZ1JZXW000001", "Volkswagen", "Golf IV", 2000, "1.6 бензин"));
        catalog.addPart(new Part("p-101", "Фильтр масляный", "MANN-FILTER", 890, 12, vehicleId));
        catalog.addPart(new Part("p-204", "Фильтр воздушный", "Bosch", 1240, 7, vehicleId));
        catalog.addPart(new Part("p-305", "Тормозные колодки передние", "TRW", 3490, 4, vehicleId));
        catalog.addPart(new Part("p-406", "Свеча зажигания", "NGK", 620, 0, vehicleId));
        return catalog;
    }

    public static void main(String[] args) {
        String vin = args.length > 0 ? args[0] : "WVWZZZ1JZXW000001";
        SearchResult result = new VinPartsService(createDemoCatalog()).search(vin);
        if (!result.isSuccessful()) {
            System.out.println(result.error);
            System.exit(1);
        }
        Vehicle vehicle = result.vehicle;
        System.out.printf("Автомобиль: %s %s, %d г., %s%n", vehicle.make, vehicle.model, vehicle.year, vehicle.engine);
        System.out.println("Доступные совместимые детали:");
        for (Part part : result.parts) {
            System.out.printf("- %s (%s): %d руб.; остаток %d%n", part.name, part.brand, part.price, part.stock);
        }
    }
}
