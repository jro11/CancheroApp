package com.courtbooking.shared.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.testing.OpenApiContract;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

class ErrorStatusContractTest {

    private static final Pattern CODE = Pattern.compile("[A-Z_]{4,}");

    @Test
    void everyErrorCodeHasTheStatusThatOpenApiDocuments() {
        Set<ErrorCode> documented = EnumSet.noneOf(ErrorCode.class);
        for (OpenApiContract.Operation operation : OpenApiContract.operations()) {
            operation.responses().forEach((status, description) -> {
                for (Matcher match = CODE.matcher(description); status >= 400 && match.find();) {
                    Arrays.stream(ErrorCode.values())
                            .filter(code -> code.getValue().equals(match.group()))
                            .forEach(code -> {
                                documented.add(code);
                                assertThat(Problems.statusOf(code).value())
                                        .as("%s in %s", code, operation)
                                        .isEqualTo(status);
                            });
                }
            });
        }
        // INTERNAL_ERROR is never a documented answer of an operation.
        assertThat(documented).containsExactlyInAnyOrderElementsOf(
                EnumSet.complementOf(EnumSet.of(ErrorCode.INTERNAL_ERROR)));
    }
}
