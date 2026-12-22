package com.courtbooking.club;

import com.courtbooking.api.model.Sport;
import java.util.UUID;

public record CourtInfo(UUID id, UUID clubId, String name, Sport sport, boolean indoor,
                        int slotMinutes, boolean active, int displayOrder) {
}
