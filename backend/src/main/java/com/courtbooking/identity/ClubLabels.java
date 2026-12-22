package com.courtbooking.identity;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

/** Implemented by the club module: a session lists the slug and name of each club. */
public interface ClubLabels {

    /** Unknown ids are left out. */
    Map<UUID, ClubLabel> of(Collection<UUID> clubIds);
}
