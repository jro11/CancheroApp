package com.courtbooking.shared.internal;

import com.courtbooking.api.model.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;

/** The shape of every error response, and which HTTP status goes with each code. */
final class Problems {

    private Problems() {
    }

    static ProblemDetail of(HttpStatusCode status, ErrorCode code, HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatus(status);
        problem.setType(URI.create("about:blank"));
        HttpStatus known = HttpStatus.resolve(status.value());
        problem.setTitle(known == null ? "Error" : known.getReasonPhrase());
        problem.setProperty("code", code.getValue());
        problem.setProperty("requestId", request.getAttribute(RequestIdFilter.NAME));
        return problem;
    }

    /** As documented in openapi.yaml. A new code does not compile until it is listed here. */
    static HttpStatus statusOf(ErrorCode code) {
        return switch (code) {
            case VALIDATION_FAILED -> HttpStatus.BAD_REQUEST;
            case UNAUTHENTICATED, INVALID_CREDENTIALS -> HttpStatus.UNAUTHORIZED;
            case FORBIDDEN, EMAIL_NOT_VERIFIED -> HttpStatus.FORBIDDEN;
            case NOT_FOUND -> HttpStatus.NOT_FOUND;
            case CONFLICT, EMAIL_ALREADY_REGISTERED, SLOT_TAKEN, CANCELLATION_NOT_ALLOWED,
                    INVALID_STATUS_TRANSITION, SERIES_CONFLICT, LAST_OWNER -> HttpStatus.CONFLICT;
            case TOKEN_INVALID, SLOT_NOT_BOOKABLE, OUTSIDE_BOOKING_WINDOW,
                    USER_NOT_FOUND -> HttpStatus.UNPROCESSABLE_CONTENT;
            case RATE_LIMITED -> HttpStatus.TOO_MANY_REQUESTS;
            case INTERNAL_ERROR -> HttpStatus.INTERNAL_SERVER_ERROR;
            case PAYMENT_PROVIDER_UNAVAILABLE -> HttpStatus.BAD_GATEWAY;
        };
    }

    /** For errors raised by the framework, which only come with a status. */
    static ErrorCode codeFor(HttpStatusCode status) {
        return switch (status.value()) {
            case 401 -> ErrorCode.UNAUTHENTICATED;
            case 403 -> ErrorCode.FORBIDDEN;
            case 404 -> ErrorCode.NOT_FOUND;
            case 409 -> ErrorCode.CONFLICT;
            case 429 -> ErrorCode.RATE_LIMITED;
            default -> status.is4xxClientError() ? ErrorCode.VALIDATION_FAILED : ErrorCode.INTERNAL_ERROR;
        };
    }
}
