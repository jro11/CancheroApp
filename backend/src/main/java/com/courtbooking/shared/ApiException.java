package com.courtbooking.shared;

import com.courtbooking.api.model.ErrorCode;
import java.util.List;

/** An error the client is told about, as a stable code. It becomes problem+json. */
public class ApiException extends RuntimeException {

    private final ErrorCode code;
    private final List<SlotRef> conflicts;

    public ApiException(ErrorCode code) {
        this(code, List.of());
    }

    public ApiException(ErrorCode code, List<SlotRef> conflicts) {
        super(code.getValue());
        this.code = code;
        this.conflicts = List.copyOf(conflicts);
    }

    public ErrorCode code() {
        return code;
    }

    public List<SlotRef> conflicts() {
        return conflicts;
    }
}
