# Contract between backend modules

What each module offers the others. T-002 creates these types with minimal implementations, so the modules can be built at the same time. Names and signatures are fixed; ask the orchestrator to change them.

All types live in the root package of their module. The rest goes in `internal`.

**Enums.** `ErrorCode`, `Sport`, `BookingKind`, `BookingStatus`, `PaymentStatus` and `RefundStatus` are the ones generated from `openapi.yaml` (`com.courtbooking.api.model`); do not declare them again. Every module may use the generated package. `ClubRole` is declared in `identity`, because its order has a meaning.

## shared

```java
public final class Ids { public static UUID next(); }                 // UUID version 7

public class ApiException extends RuntimeException {                  // → problem+json
    public ApiException(ErrorCode code) { … }
    public ApiException(ErrorCode code, List<SlotRef> conflicts) { … }
}

public record SlotRef(UUID courtId, Instant startsAt, Instant endsAt) {}

// Authentication.getName() is the id of the user, as text. Empty for guests and for jobs.
public interface SignedInUser { Optional<UUID> id(); }

public interface AuditLog {                                           // the actor is SignedInUser
    void record(UUID clubId, String action, String entityType, UUID entityId, Map<String, ?> data);
}

public interface CourtLock { void acquire(UUID courtId); }            // SELECT … FOR NO KEY UPDATE; needs a transaction

// implemented by notification
public interface Outbox { void enqueue(OutboxMessage message); }      // inside the caller's transaction

public record OutboxMessage(String type, String recipient, Locale locale, String dedupeKey,
                            Instant availableAt, Map<String, ?> payload) {}
```

## identity

```java
public record AuthenticatedUser(UUID id, String email, boolean emailVerified, Locale locale) {}

public interface CurrentUser {
    Optional<AuthenticatedUser> find();
    AuthenticatedUser require();                                      // UNAUTHENTICATED
}

public enum ClubRole { STAFF, OWNER }

public record TeamMember(UUID userId, String email, String fullName, Locale locale, ClubRole role) {}

public interface ClubAccess {                                         // owns the table club_member
    ClubRole require(UUID clubId, ClubRole minimum);                  // NOT_FOUND if not a member, FORBIDDEN if below
    List<TeamMember> team(UUID clubId);
    List<TeamMember> team(UUID clubId, ClubRole role);
    TeamMember add(UUID clubId, String email, ClubRole role);         // USER_NOT_FOUND, or CONFLICT if already a member
    void remove(UUID clubId, UUID userId);                            // NOT_FOUND, LAST_OWNER; safe if two owners leave at once
}

// implemented by club; getSession needs the slug and the name of each club
public interface ClubLabels { Map<UUID, ClubLabel> of(Collection<UUID> clubIds); }
public record ClubLabel(String slug, String name) {}

public record EmailVerified(UUID userId, String email) {}             // event
```

## club

```java
public record ClubInfo(UUID id, String slug, String name, String address, String city, String phone,
                       ZoneId zone, String currency, Policy policy, boolean active) {}

public record Policy(int depositPercent, int holdMinutes, int cancellationDeadlineHours,
                     int guestBookingWindowDays, int memberBookingWindowDays,
                     boolean loyaltyEnabled, int loyaltyMinCompleted, int loyaltyDepositPercent) {}

public record CourtInfo(UUID id, UUID clubId, String name, Sport sport, boolean indoor,
                        int slotMinutes, boolean active, int displayOrder) {}

public record PricedSlot(UUID courtId, Instant startsAt, Instant endsAt, long priceCents) {}

public interface ClubDirectory {
    ClubInfo bySlug(String slug);                                     // active only, or NOT_FOUND
    ClubInfo byId(UUID clubId);
    List<CourtInfo> courts(UUID clubId, boolean includeInactive);
}

public interface SlotCatalog {
    boolean isOpen(UUID clubId, LocalDate date);
    List<PricedSlot> slots(UUID clubId, LocalDate date);              // active courts; slots without a price are left out
    // The sum of the slots completely inside the range; slots without a price add nothing. Empty if there is none.
    OptionalLong price(UUID courtId, Instant startsAt, Instant endsAt);
    long deposit(long priceCents, int depositPercent);                // rounded up to a whole peso, never above the price
    long openMinutes(UUID clubId, LocalDate date);
}
```

## payment

```java
public interface Payments {
    UUID open(NewPayment payment);                                    // inside the caller's transaction, status CREATED
    Checkout checkout(UUID paymentId, CheckoutDetails details);       // outside any transaction; PAYMENT_PROVIDER_UNAVAILABLE
    Optional<PaymentView> ofBooking(UUID bookingId);
    void requestFullRefund(UUID bookingId, RefundReason reason);      // inside the caller's transaction; no-op if nothing was paid
    void checkIfStale(UUID bookingId);                                // at most one provider call every 5 s
}

public record NewPayment(UUID bookingId, UUID clubId, long amountCents, String currency) {}
public record CheckoutDetails(String title, String payerEmail, Duration expiresIn, String bookingReference) {}
public record Checkout(String providerOrderId, String url) {}
public enum RefundReason { CUSTOMER_CANCELLED, CLUB_CANCELLED, LATE_PAYMENT, AMOUNT_MISMATCH }
public record RefundView(RefundStatus status, long amountCents, Optional<Instant> completedAt) {}
public record PaymentView(PaymentStatus status, long amountCents, String checkoutUrl, Optional<RefundView> refund) {}

// events
public record PaymentApproved(UUID bookingId) {}
public record PaymentRejected(UUID bookingId) {}
public record RefundSucceeded(UUID refundId, UUID bookingId) {}
public record RefundFailed(UUID refundId, UUID bookingId) {}
public record PaymentChargedBack(UUID paymentId, UUID bookingId) {}
```

The events are published inside the transaction that changes the payment. Listen with a plain synchronous `@EventListener` and let exceptions out: the change is undone and applied again later. With `REQUIRES_NEW` or `@Async`, `requestFullRefund` finds nothing paid; after the commit, a failure loses the event. `PaymentApproved` may arrive late, for a booking in any state, and after `PaymentRejected`; only this event confirms a booking, never `ofBooking`. `checkout` and `checkIfStale` are refused inside any transaction.

The `Payments` service is what `booking` uses. `PaymentGateway` (spec 04) is the port to the provider and is internal to `payment`.

## booking

```java
public interface BookingReader {
    BookingView get(UUID bookingId);
    String manageLink(UUID bookingId);
}

public enum CancelledBy { CUSTOMER, CLUB }

public record BookingView(UUID id, String reference, UUID clubId, UUID courtId, Optional<UUID> userId,
                          BookingKind kind, BookingStatus status, Instant startsAt, Instant endsAt,
                          @Nullable String customerName, @Nullable String customerEmail, @Nullable String customerPhone,
                          Locale locale, long priceCents, long depositCents, Instant refundableUntil,
                          Optional<CancelledBy> cancelledBy) {}

public record PlayerTerms(int windowDays, int depositPercent) {}      // calculated by booking, spec 09

// events; all carry what a listener needs to filter without a query
public record BookingCreated(UUID bookingId, UUID clubId, UUID courtId, LocalDate localDate) {}
public record BookingConfirmed(UUID bookingId, UUID clubId, UUID courtId, LocalDate localDate) {}
public record BookingCancelled(UUID bookingId, UUID clubId, UUID courtId, LocalDate localDate, CancelledBy by, boolean refunded) {}
public record BookingExpired(UUID bookingId, UUID clubId, UUID courtId, LocalDate localDate) {}
public record LatePaymentRefunded(UUID bookingId, UUID clubId) {}
```

## notification

Offers no types of its own. It implements `Outbox` from `shared` and owns the table `outbox_message`.
