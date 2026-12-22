package com.courtbooking.testing;

import java.io.IOException;
import java.io.Reader;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.yaml.snakeyaml.Yaml;

/** Reads docs/contracts/openapi.yaml, so tests can hold the code to it. */
public final class OpenApiContract {

    private static final List<String> METHODS = List.of("get", "post", "put", "patch", "delete");

    /**
     * @param isPublic  no session needed
     * @param responses status to description
     */
    public record Operation(String method, String path, boolean isPublic, Map<Integer, String> responses) {

        @Override
        public String toString() {
            return method + " " + path;
        }
    }

    private OpenApiContract() {
    }

    public static List<Operation> operations() {
        Map<String, Object> contract = load();
        Object defaultSecurity = contract.get("security");
        List<Operation> operations = new ArrayList<>();
        map(contract.get("paths")).forEach((path, item) -> map(item).forEach((method, definition) -> {
            if (METHODS.contains(method)) {
                Map<String, Object> operation = map(definition);
                Object security = operation.getOrDefault("security", defaultSecurity);
                operations.add(new Operation(method.toUpperCase(), path,
                        security == null || ((List<?>) security).isEmpty(), responses(operation)));
            }
        }));
        return operations;
    }

    private static Map<Integer, String> responses(Map<String, Object> operation) {
        Map<Integer, String> responses = new LinkedHashMap<>();
        map(operation.get("responses")).forEach((status, response) ->
                responses.put(Integer.parseInt(status), String.valueOf(map(response).get("description"))));
        return responses;
    }

    private static Map<String, Object> load() {
        try (Reader reader = Files.newBufferedReader(Path.of("..", "docs", "contracts", "openapi.yaml"))) {
            return new Yaml().load(reader);
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object value) {
        return (Map<String, Object>) value;
    }
}
